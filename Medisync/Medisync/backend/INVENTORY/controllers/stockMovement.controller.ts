import { Request, Response } from 'express';
import * as StockMovementModel from '../models/inventoryStockMovement.model.js';

export const createStockMovement = async (req: Request, res: Response) => {
  try {
    const movement = await StockMovementModel.createStockMovement(req.body);
    res.status(201).json(movement);
  } catch (error: any) {
    res.status(400).json({ message: 'Failed to create stock movement', error: error.message });
  }
};

export const listStockMovementsByProduct = async (req: Request, res: Response) => {
  try {
    const movements = await StockMovementModel.listStockMovementsByProduct(req.params.product_id);
    res.json(movements);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch stock movements', error: error.message });
  }
};

export const listStockMovementsByBatch = async (req: Request, res: Response) => {
  try {
    const movements = await StockMovementModel.listStockMovementsByBatch(req.params.batch_id);
    res.json(movements);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch stock movements', error: error.message });
  }
};
