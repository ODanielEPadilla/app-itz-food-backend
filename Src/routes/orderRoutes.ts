import express from "express";
import { jwtCheck, jwtParse } from "../middleware/auth.js";
import {
  createCheckOutSession,
  getOrders,
  getRestaurantOrders,
  stripeWebhookHandler,
  updateOrderStatus,
} from "../controllers/ordercontroller.js";

const router = express.Router();

router.post(
  "/checkout/create-checkout-session",
  jwtCheck,
  jwtParse,
  createCheckOutSession
);

router.post("/checkout/webhook", stripeWebhookHandler);

router.get("/", jwtCheck, jwtParse, getOrders);

router.get("/order", jwtCheck, jwtParse, getRestaurantOrders);

router.patch("/:orderId/status", jwtCheck, jwtParse, updateOrderStatus);

export default router;
