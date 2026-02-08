import { Request, Response } from 'express';
import * as CategoryModel from '../models/inventoryCategory.model.js';

export const createCategory = async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;
    const category = await CategoryModel.createCategory(name, description);
    res.status(201).json(category);
  } catch (error: any) {
    res.status(400).json({ message: 'Failed to create category', error: error.message });
  }
};

export const listCategories = async (_req: Request, res: Response) => {
  try {
    const categories = await CategoryModel.listCategories();
    res.json(categories);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch categories', error: error.message });
  }
};

export const updateCategory = async (req: Request, res: Response) => {
  try {
    const updated = await CategoryModel.updateCategory(req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: 'Category not found or no changes' });
    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ message: 'Failed to update category', error: error.message });
  }
};

export const deleteCategory = async (req: Request, res: Response) => {
  try {
    await CategoryModel.deleteCategory(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to delete category', error: error.message });
  }
};
