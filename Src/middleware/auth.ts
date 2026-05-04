import { Request, Response, NextFunction } from 'express';
import { auth, auth as authTypes } from 'express-oauth2-jwt-bearer';
import User from '../../models/userModel.js';

declare global {
    namespace Express {
        interface Request {
            auth0Id: string,
            userId: string;
            // Añadimos el tipo para la propiedad auth que inyecta express-oauth2-jwt-bearer
            auth?: {
                payload: { sub: string };
            };
        }
    }
}//fin declare global

const auth0Audience = process.env.AUTH0_AUDIENCE;
const auth0Issuer = process.env.AUTH0_ISSUER_BASE_URL;

if (!auth0Audience || !auth0Issuer) {
    throw new Error('Faltan variables de entorno de Auth0: AUTH0_AUDIENCE o AUTH0_ISSUER_BASE_URL');
}

export const jwtCheck = auth({
  audience: auth0Audience,
  issuerBaseURL: auth0Issuer,
  tokenSigningAlg: 'RS256'
});

export const jwtParse = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // jwtCheck ya validó el token. Ahora obtenemos el sub (auth0Id) desde req.auth
    const auth0Id = req.auth?.payload.sub;

    if (!auth0Id) {
        console.log('jwtParse - No se encontró el claim "sub" en el token');
        res.status(401).json({ message: 'Autorización denegada' });
        return;
    }

    try {
        const user = await User.findOne({ auth0Id });

        if (!user) {
            // Este es el error más común: el usuario está logueado en Auth0 pero no existe en tu MongoDB.
            // Esto ocurre si intentas un GET antes de que se haya ejecutado el POST de creación de usuario.
            console.log(`jwtParse - Usuario con auth0Id ${auth0Id} no encontrado en la base de datos`);
            res.status(401).json({ message: 'Usuario no registrado en la base de datos' });
            return;
        }

        req.auth0Id = auth0Id;
        req.userId = user._id.toString();
        
        console.log('jwtParse - Autorización concedida');
        next();
    } catch (error) {
        console.log('jwtParse - catch Autorización denegada', error);
        res.status(401).json({ message: 'Autorización denegada' });
    }
};
