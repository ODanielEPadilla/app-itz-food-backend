import "dotenv/config";
import type { Request, Response } from "express";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import morgan from "morgan";
import { v2 as cloudinary } from "cloudinary";

import restauranteRoutes from "./routes/restauranteRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

mongoose
  .connect(process.env.DB_CONNECTION_STRING as string)
  .then(() => {
    console.log("Base de datos conectada");
  })
  .catch((e) => {
    console.log("Error al conectar");
    console.log(e);
  });

const app = express();

app.use(
  cors({
    origin: [
      "https://app-itz-food-frontend-xh5u.onrender.com",
      "https://app-itz-food-frontend-j6s7.onrender.com",
      "http://localhost:5173",
      "https://localhost:5173",
    ],
    credentials: true,
  })
);

app.use(morgan("dev"));

app.use("/api/order/checkout/webhook", express.raw({ type: "*/*" }));
app.use(express.json());

app.get("/health", async (req: Request, res: Response) => {
  res.send({ message: "Servidor OK!" });
});

app.get("/", async (req: Request, res: Response) => {
  res.redirect("/health");
});

const userRoute = (await import("./userRoute.js")).default;

app.use("/api/user", userRoute);
app.use("/api/restaurante", restauranteRoutes);
app.use("/api/order", orderRoutes);

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log("App corriendo en el puerto " + port);
});