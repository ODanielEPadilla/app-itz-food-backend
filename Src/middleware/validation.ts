import { body, validationResult } from "express-validator";
import { Request, Response, NextFunction } from "express";

const handleValidationErrors = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<any> => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    console.log("Errores de validación:", errors.array());
    return res.status(400).json({ errors: errors.array() });
  }

  next();
};

export const parseRestaurantFormData = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (typeof req.body.cuisines === "string") {
      req.body.cuisines = JSON.parse(req.body.cuisines);
    }

    if (typeof req.body.menuItems === "string") {
      req.body.menuItems = JSON.parse(req.body.menuItems);
    }

    req.body.deliveryPrice = Number(req.body.deliveryPrice);
    req.body.estimatedDeliveryTime = Number(req.body.estimatedDeliveryTime);

    if (Array.isArray(req.body.menuItems)) {
      req.body.menuItems = req.body.menuItems.map(
        (item: { name: string; price: string | number }) => ({
          name: item.name,
          price: Number(item.price),
        })
      );
    }

    next();
  } catch (error) {
    console.log("Error al convertir FormData:", error);
    return res.status(400).json({
      message: "Los datos del restaurante tienen un formato inválido",
    });
  }
};

export const validateUserRequest = [
  body("name").isString().notEmpty().withMessage("El nombre debe de ser string"),

  body("address")
    .isString()
    .notEmpty()
    .withMessage("La dirección debe de ser string"),

  body("city").isString().notEmpty().withMessage("La ciudad debe de ser string"),

  body("country").isString().notEmpty().withMessage("El país debe de ser string"),

  handleValidationErrors,
];

export const validateRestaurantRequest = [
  body("restaurantName")
    .notEmpty()
    .withMessage("El nombre del restaurante es requerido"),

  body("city").notEmpty().withMessage("La ciudad es requerida"),

  body("country").notEmpty().withMessage("El país es requerido"),

  body("deliveryPrice")
    .isFloat({ min: 0 })
    .withMessage("El precio de entrega debe ser un número positivo"),

  body("estimatedDeliveryTime")
    .isFloat({ min: 0 })
    .withMessage("El tiempo estimado de entrega debe ser un número positivo"),

  body("cuisines")
    .isArray({ min: 1 })
    .withMessage("Debes seleccionar al menos un tipo de cocina"),

  body("menuItems")
    .isArray({ min: 1 })
    .withMessage("El menú debe tener al menos un item"),

  body("menuItems.*.name")
    .notEmpty()
    .withMessage("El nombre del item del menú es requerido"),

  body("menuItems.*.price")
    .isFloat({ min: 0 })
    .withMessage("El precio del item del menú debe ser un número positivo"),

  handleValidationErrors,
];
