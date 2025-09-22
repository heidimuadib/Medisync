import { Request, Response } from 'express';
import { processPaymentService } from '../services/pos.service';

export const searchProducts = (req: Request, res: Response) => {
  // TODO: Implement product/service search
  res.json([]);
};

export const getStockLevel = (req: Request, res: Response) => {
  // TODO: Implement stock level lookup
  res.json({ stock: 0 });
};

export const getPatient = (req: Request, res: Response) => {
  // TODO: Implement patient lookup
  res.json({});
};

export const processPayment = async (req: Request, res: Response) => {
  try {
    const result = await processPaymentService(req.body);
    res.json(result);
  } catch (err) {
    console.error('Error processing payment:', err);
    res.status(500).json({ success: false, error: 'Failed to process payment' });
  }
};
