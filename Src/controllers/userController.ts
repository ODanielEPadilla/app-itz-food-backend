import { Request, Response } from 'express';
import User from '../models/userModel.js';

//Funcion  para crear un usuario
export const createUser = async (req: Request, res: Response) => {
    //1. Verificar si el usuario ya existe 
    //2. Crear el usuario si no existe
    //3. Regresar el objeto usuario al cliente (frontend)
    try {
        console.log("Petición recibida:", req.body);
        const { auth0Id, email } = req.body;

        if (!auth0Id || !email) {
            console.error("Faltan campos: auth0Id o email");
            res.status(400).json({ message: 'Faltan campos: auth0Id o email' });
            return;
        }

        const existingUser = await User.findOne({ auth0Id });

        if (existingUser) { //El usuario ya existe
            console.log("Usuario ya existe:", existingUser);
            res.status(200).json(existingUser);
            return;
        }
        const newUser = new User(req.body);
        await newUser.save();
        console.log("Usuario creado:", newUser);

        res.status(201).json(newUser.toObject());
    } catch (error) {
        console.error("Error en createUser:", error);
        res.status(500).json({ message: 'Error al crear el usuario', error: String(error) });
    }
} // fin del createUser

// Funcion para actualizar un perfil de usuario 
export const updateUser = async (req: Request, res: Response): Promise<any> => {
    try {
        const { name, address, city, country } = req.body;
        const user = await User.findById(req.userId);

        if (!user) {
            return res.status(404).json({ message: 'Usuario no encontrado' });
        }

        user.name = name;
        user.address = address;
        user.city = city;
        user.country = country;

        await user.save();
        return res.json(user);
    } catch (error) {
        console.error('Error en updateUser:', error);
        return res.status(500).json({ message: 'Error al actualizar el usuario' });
    }
};
export const getUser = async (req: Request, res: Response): Promise<any> => {
  try {
    const auth0Id = req.auth?.payload?.sub;

    if (!auth0Id) {
      return res.status(401).json({ message: "Token inválido" });
    }

    const currentUser = await User.findOne({ auth0Id });

    if (!currentUser) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    return res.json(currentUser);
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Error al obtener el usuario" });
  }
};
 