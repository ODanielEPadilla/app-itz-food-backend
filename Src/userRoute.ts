import express from 'express';
import { createUser, updateUser, getUser } from './controllers/userController.js';
import { jwtCheck, jwtParse } from './middleware/auth.js';
import { validateUserRequest } from './middleware/validation.js';

const router = express.Router();

router.post('/', jwtCheck, createUser); //Ruta para crear un  usuario
router.put('/', jwtCheck, jwtParse, validateUserRequest, updateUser); //Ruta para actualizar un usuario
router.get('/', jwtCheck, jwtParse, getUser); //Ruta para obtener los datos de un usuario

export default router;
