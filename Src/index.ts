import "dotenv/config";
import type { Request, Response } from 'express';
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import morgan from "morgan";

mongoose.connect(process.env.DB_CONNECTION_STRING as string)
    .then( () => {
        console.log("Base de datos conectada");
    })
    .catch( (e) => {
        console.log("Error al conectar");
        console.log(e); 
    })



const app = express();
app.use(express.json());
app.use(cors({
  origin: [
    "https://app-itz-food-frontend-nqbx.onrender.com",
    "https://app-itz-food-frontend.onrender.com",
    "http://localhost:5173",
    "https://localhost:5173"
  ],
  credentials: true
}));
app.use(morgan('dev'));

//Ruta para verificar que el se este ejecutando
app.get('/health', async (req: Request, res: Response)=>{
    res.send({message: "Servidor OK!"})
})

app.get('/', async(req:Request, res: Response)=>{
    res.redirect('/health');
})

// Cargamos las rutas dinámicamente para asegurar que dotenv haya cargado las variables
const userRoute = (await import("./userRoute.js")).default;
app.use('/api/user', userRoute);

const port = process.env.PORT || 3000

app.listen(port, ()=>{
  console.log("App corriendo en el puerto " + port);
})