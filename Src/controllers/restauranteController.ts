import type { Request, Response } from "express";
import Restaurante from "../models/restauranteModel.js";
import cloudinary from "cloudinary";

const uploadImage = async (image: Express.Multer.File) => {
  const base64Image = Buffer.from(image.buffer).toString("base64");
  const dataURI = `data:${image.mimetype};base64,${base64Image}`;

  const uploadResponse = await cloudinary.v2.uploader.upload(dataURI, {
    folder: "restaurantes",
  });

  return uploadResponse.secure_url;
};

const parseArrayField = (field: unknown): string[] => {
  if (Array.isArray(field)) return field as string[];
  if (typeof field === "string") return JSON.parse(field);
  return [];
};

export const getRestaurante = async (req: Request, res: Response) => {
  try {
    const restaurante = await Restaurante.findOne({ user: req.userId });

    if (!restaurante) {
      return res.status(404).json({
        message: "Restaurante no encontrado",
      });
    }

    res.json(restaurante);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: "Error al obtener los datos de un restaurante",
    });
  }
};

export const createRestaurante = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "No se subió ninguna imagen",
      });
    }

    const imageUrl = await uploadImage(req.file as Express.Multer.File);

    const restaurante = new Restaurante({
      user: req.userId,
      restaurantName: req.body.restaurantName,
      city: req.body.city,
      country: req.body.country,
      deliveryPrice: Number(req.body.deliveryPrice),
      estimatedDeliveryTime: Number(req.body.estimatedDeliveryTime),
      cuisines: parseArrayField(req.body.cuisines),
      menuItems: JSON.parse(req.body.menuItems),
      imageUrl,
      lastUpdate: new Date(),
    });

    await restaurante.save();

    res.status(201).send(restaurante);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: "Error al crear el restaurante",
    });
  }
};

export const updateRestaurante = async (req: Request, res: Response) => {
  try {
    const restaurante = await Restaurante.findOne({ user: req.userId });

    if (!restaurante) {
      return res.status(404).json({
        message: "Restaurante no encontrado",
      });
    }

    restaurante.restaurantName = req.body.restaurantName;
    restaurante.city = req.body.city;
    restaurante.country = req.body.country;
    restaurante.deliveryPrice = Number(req.body.deliveryPrice);
    restaurante.estimatedDeliveryTime = Number(req.body.estimatedDeliveryTime);
    restaurante.cuisines = parseArrayField(req.body.cuisines);
    restaurante.menuItems = JSON.parse(req.body.menuItems);
    restaurante.lastUpdate = new Date();

    if (req.file) {
      restaurante.imageUrl = await uploadImage(req.file as Express.Multer.File);
    }

    await restaurante.save();
    return res.status(200).json(restaurante);
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Error al actualizar el restaurante",
    });
  }
};

export const searchRestaurante = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const city = req.params.city as string;
    const searchQuery = (req.query.searchQuery as string) || "";
    const selectedCuisines = (req.query.selectedCuisines as string) || "";
    const sortOption = (req.query.sortOption as string) || "lastUpdate";
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = 2;

    const query: any = {
      city: new RegExp(city, "i"),
    };

    if (selectedCuisines) {
      const cuisinesArray = selectedCuisines.split(",");
      query.cuisines = { $all: cuisinesArray };
    }

    if (searchQuery) {
      const searchRegex = new RegExp(searchQuery, "i");
      query.$or = [
        { restaurantName: searchRegex },
        { cuisines: { $in: [searchRegex] } },
      ];
    }

    const sortOptionsMap: Record<string, any> = {
      bestMatch: { lastUpdate: -1 },
      deliveryPrice: { deliveryPrice: 1 },
      estimatedDeliveryTime:  { estimatedDeliveryTime: 1 },
      lastUpdate: { lastUpdate: -1 },
    };

    const restaurants = await Restaurante.find(query)
      .sort(sortOptionsMap[sortOption] || sortOptionsMap.lastUpdate)
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean();

    const total = await Restaurante.countDocuments(query);
    const pages = Math.ceil(total / pageSize);

    return res.json({
      data: restaurants,
      pagination: {
        total,
        page,
        pages,
      },
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Error al buscar restaurantes",
    });
  }
};

export const getRestauranteById = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const restaurante = await Restaurante.findById(req.params.restaurantId);
    if (!restaurante) {
      return res.status(404).json({ message: "Restaurante no encontrado" });
    }
    return res.json(restaurante);
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: "Error al obtener los datos del restaurante" });
  }
};