import { Request, Response } from 'express';
import * as ProductModel from '../models/inventoryProduct.model';

export const createProduct = async (req: Request, res: Response) => {
  try {
    const product = await ProductModel.createProduct(req.body);
    res.status(201).json(product);
  } catch (error: any) {
    res.status(400).json({ message: 'Failed to create product', error: error.message });
  }
};

export const getProductById = async (req: Request, res: Response) => {
  try {
    const product = await ProductModel.getProductById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch product', error: error.message });
  }
};

export const listProducts = async (_req: Request, res: Response) => {
  try {
    const products = await ProductModel.listProducts();
    res.json(products);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch products', error: error.message });
  }
};

export const updateProduct = async (req: Request, res: Response) => {
  try {
    const updated = await ProductModel.updateProduct(req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: 'Product not found or no changes' });
    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ message: 'Failed to update product', error: error.message });
  }
};

export const deleteProduct = async (req: Request, res: Response) => {
  try {
    await ProductModel.deleteProduct(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to delete product', error: error.message });
  }
};
