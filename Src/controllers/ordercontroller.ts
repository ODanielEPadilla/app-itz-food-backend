import type { Request, Response } from "express";
import Stripe from "stripe";
import Restaurante, { type MenuItemType } from "../models/restauranteModel.js";
import Order from "../models/orderModels.js";

const STRIPE_API_KEY =
  process.env.STRIPE_API_KEY ||
  process.env.Stripe_API_Key ||
  process.env.SECRET_KEY;

if (!STRIPE_API_KEY) {
  throw new Error(
    "Falta la llave de Stripe. Define STRIPE_API_KEY (o Stripe_API_Key/SECRET_KEY) en .env"
  );
}

const STRIPE = new Stripe(STRIPE_API_KEY);
const FRONTEND_URL = process.env.FRONTEND_URL as string;
const STRIPE_ENDPOINT_SECRET = (
  process.env.STRIPE_WEBHOOK_SECRET ||
  process.env.STRIPE_ENDPOINT_SECRET ||
  ""
).trim();

type CheckOutSessionRequest = {
  cartItems: {
    menuItemId: string;
    name: string;
    quantity: string;
  }[];
  deliveryDetails: {
    email: string;
    name: string;
    address: string;
    city: string;
  };
  restaurantId: string;
};

const createLineItems = (
  checkOutSessionRequest: CheckOutSessionRequest,
  menuItems: MenuItemType[]
) => {
  const lineItems = checkOutSessionRequest.cartItems.map((cartItem) => {
    const menuItem = menuItems.find(
      (item) => item._id.toString() === cartItem.menuItemId.toString()
    );

    if (!menuItem) {
      throw new Error(`MenuItem no encontrado ${cartItem.menuItemId}`);
    }

    const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = {
      price_data: {
        currency: "mxn",
        unit_amount: Math.round(menuItem.price * 100),
        product_data: {
          name: menuItem.name,
        },
      },
      quantity: parseInt(cartItem.quantity),
    };
    return lineItem;
  });

  return lineItems;
};

const createSession = async (
  lineItems: Stripe.Checkout.SessionCreateParams.LineItem[],
  orderId: string,
  deliveryPrice: number,
  restaurantId: string
) => {
  const sessionData = await STRIPE.checkout.sessions.create({
    line_items: lineItems,
    shipping_options: [
      {
        shipping_rate_data: {
          display_name: "Delivery",
          type: "fixed_amount",
          fixed_amount: {
            amount: Math.round(deliveryPrice * 100),
            currency: "mxn",
          },
        },
      },
    ],
    mode: "payment",
    metadata: {
      orderId,
      restaurantId,
    },
    success_url: `${FRONTEND_URL}/order-status?success=true`,
    cancel_url: `${FRONTEND_URL}/detail/${restaurantId}?cancelled=true`,
  });

  return sessionData;
};

export const createCheckOutSession = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const checkOutSessionRequest: CheckOutSessionRequest = req.body;
    const restaurante = await Restaurante.findById(checkOutSessionRequest.restaurantId);

    if (!restaurante) {
      return res.status(404).json({ message: "Restaurant not found" });
    }

    const cartItems = checkOutSessionRequest.cartItems.map((item) => ({
      menuItemId: item.menuItemId,
      name: item.name,
      quantity: parseInt(String(item.quantity), 10),
    }));

    const newOrder = new Order({
      restaurant: restaurante._id,
      user: req.userId,
      status: "placed",
      deliveryDetails: checkOutSessionRequest.deliveryDetails,
      cartItems,
      createdAt: new Date(),
    });

    await newOrder.save();
    console.log("Orden guardada en MongoDB:", newOrder._id.toString());

    const lineItems = createLineItems(checkOutSessionRequest, restaurante.menuItems);
    const session = await createSession(
      lineItems,
      newOrder._id.toString(),
      restaurante.deliveryPrice,
      restaurante._id.toString()
    );

    if (!session.url) {
      return res
        .status(500)
        .json({ messsage: "Error al crear una sesión de Stripe" });
    }

    newOrder.totalAmount = session.amount_total || undefined;
    await newOrder.save();
    return res.json({ url: session.url });
  } catch (error: any) {
    console.log("Error al crear la sesión");
    return res.status(500).json({ messsage: error?.raw?.message ?? error.message });
  }
};

export const stripeWebhookHandler = async (
  req: Request,
  res: Response
): Promise<any> => {
  let event: Stripe.Event;

  if (!STRIPE_ENDPOINT_SECRET) {
    console.log(
      "Falta STRIPE_WEBHOOK_SECRET en .env (copia el whsec_... de stripe listen)"
    );
    return res.status(500).send("Webhook secret not configured");
  }

  try {
    const sig = req.headers["stripe-signature"];
    event = STRIPE.webhooks.constructEvent(
      req.body,
      sig as string,
      STRIPE_ENDPOINT_SECRET
    );
  } catch (error: any) {
    console.log(error);
    return res.status(400).send(`Webhook errors: ${error.message}`);
  }

  console.log("RECEIVED EVENT", event);

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const order = await Order.findById(session.metadata?.orderId);

    if (!order) {
      console.log("Webhook: orden no encontrada", session.metadata?.orderId);
    } else {
      order.totalAmount = session.amount_total || undefined;
      order.status = "paid";
      await order.save();
      console.log("Orden actualizada a paid:", order._id.toString());
    }
  }

  return res.status(200).send();
};

export const getOrders = async (req: Request, res: Response): Promise<any> => {
  try {
    const orders = await Order.find({ user: req.userId })
      .populate("restaurant")
      .populate("user");

    res.json(orders);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error al obtener las ordenes" });
  }
};

export const getRestaurantOrders = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const restaurant = await Restaurante.findOne({ user: req.userId });
    if (!restaurant) {
      return res.json([]);
    }

    const orders = await Order.find({ restaurant: restaurant._id })
      .populate("restaurant")
      .populate("user");

    res.json(orders);
  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: "Error al obtener las ordenes para un restaurante",
    });
  }
};

export const updateOrderStatus = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Orden no encontrada" });
    }

    const restaurant = await Restaurante.findById(order.restaurant);

    if (!restaurant || String(restaurant.user) !== String(req.userId)) {
      return res
        .status(401)
        .json({ message: "El restaurante no corresponde al usuario" });
    }

    const validStatuses = [
      "placed",
      "paid",
      "inProgress",
      "outForDelivery",
      "delivered",
    ];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Estatus inválido" });
    }

    order.status = status;
    await order.save();

    console.log("Estatus de orden actualizado:", order._id.toString(), status);
    res.status(200).json(order);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error al actualizar el status de una orden" });
  }
};
