import express from "express";
import multer from "multer";
import { param } from "express-validator";
import { jwtCheck, jwtParse } from "../middleware/auth.js";
import {
  createRestaurante,
  getRestaurante,
  getRestauranteById,
  searchRestaurante,
  updateRestaurante,
} from "../controllers/restauranteController.js";

const router = express.Router();

const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
});

router.get("/", jwtCheck, jwtParse, getRestaurante);

router.post(
  "/",
  upload.single("imageFile"),
  jwtCheck,
  jwtParse,
  createRestaurante
);

router.put(
  "/",
  upload.single("imageFile"),
  jwtCheck,
  jwtParse,
  updateRestaurante
);

router.get(
  "/search/:city",
  param("city").isString().trim().notEmpty().withMessage("Ciudad requerida"),
  searchRestaurante
);

router.get(
  "/:restaurantId",
  param("restaurantId")
    .isString()
    .trim()
    .notEmpty()
    .withMessage("Id de restaurante requerido"),
  getRestauranteById
);

export default router;