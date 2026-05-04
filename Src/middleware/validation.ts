import { body, validationResult } from 'express-validator';
import { Request, Response, NextFunction } from 'express';

const handleValidationErrors = async(
    req: Request,
    res: Response,
    next: NextFunction
) : Promise<any> => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    next();
} //Fin de handleValidationErrors

export const validateUserRequest = [
    body("name").isString()
        .notEmpty()
        .withMessage("El nombre debe de ser string"),

    body("address").isString()
        .notEmpty()
        .withMessage("La dirección debe de ser string"),

    body("city").isString()
        .notEmpty()
        .withMessage("La ciudad debe de ser string"),

    body("country").isString()
        .notEmpty()
        .withMessage("El país debe de ser string"),
    handleValidationErrors
]//Fin de validateUserRequest