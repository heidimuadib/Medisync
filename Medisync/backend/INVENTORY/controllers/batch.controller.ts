import { Request, Response } from 'express';
import * as BatchModel from '../models/inventoryBatch.model';

export const createBatch = async (req: Request, res: Response) => {
  try {
    const batch = await BatchModel.createBatch(req.body);
    res.status(201).json(batch);
  } catch (error: any) {
    res.status(400).json({ message: 'Failed to create batch', error: error.message });
  }
};

export const listBatchesByProduct = async (req: Request, res: Response) => {
  try {
    const batches = await BatchModel.listBatchesByProduct(req.params.product_id);
    res.json(batches);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch batches', error: error.message });
  }
};

export const updateBatch = async (req: Request, res: Response) => {
  try {
    const updated = await BatchModel.updateBatch(req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: 'Batch not found or no changes' });
    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ message: 'Failed to update batch', error: error.message });
  }
};

export const deleteBatch = async (req: Request, res: Response) => {
  try {
    await BatchModel.deleteBatch(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to delete batch', error: error.message });
  }
};
