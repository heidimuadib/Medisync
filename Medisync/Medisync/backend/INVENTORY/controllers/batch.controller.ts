import { Request, Response } from 'express';
import * as BatchModel from '../models/inventoryBatch.model.js';

// List batches by product (now from inventory_receive_stock_items)
export const listBatchesByProduct = async (req: Request, res: Response) => {
  try {
    const batches = await BatchModel.listBatchesByProduct(req.params.product_id);
    res.json(batches);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch batches', error: error.message });
  }
};

// Get batch details by id (from inventory_receive_stock_items)
export const getBatchById = async (req: Request, res: Response) => {
  try {
    const batch = await BatchModel.getBatchById(req.params.id);
    if (!batch) return res.status(404).json({ message: 'Batch not found' });
    res.json(batch);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch batch', error: error.message });
  }
};

// Note: Batch creation/update/deletion is now handled through receive stock transactions
// Use the receive stock endpoints to manage batches as part of receiving operations
