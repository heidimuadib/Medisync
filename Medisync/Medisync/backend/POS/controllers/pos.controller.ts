import { Request, Response } from 'express';
import { processPaymentService, preallocateTransactionService } from '../services/pos.service.js';
import { io } from '../../src/server.js';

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
    // Get cashier ID from authenticated user (JWT token) instead of trusting frontend payload
    const authenticatedUserId = (req as any).user?.id;
    
    if (!authenticatedUserId) {
      return res.status(401).json({ 
        success: false, 
        error: 'Unauthorized: Authentication required' 
      });
    }
    
    // Override cashierId from request body with authenticated user ID
    const transactionPayload = {
      ...req.body,
      cashierId: authenticatedUserId
    };
    
    const result = await processPaymentService(transactionPayload);
    
    // Emit stock update event for all products in the transaction
    if (io && req.body.items && Array.isArray(req.body.items)) {
      const productIds = req.body.items.map((item: any) => item.productId);
      
      // Emit stock update event for each affected product
      productIds.forEach((productId: string) => {
        if (productId) {
          io.emit('product:stock_updated', { productId });
          io.emit('product:updated', { id: productId }); // Also trigger product update for full refresh
        }
      });
    }
    
    res.json(result);
  } catch (err: any) {
    console.error('Error processing payment:', err);
    // Pass through error messages from FEFO logic
    const errorMessage = err?.message || 'Failed to process payment';
    res.status(500).json({ 
      success: false, 
      error: errorMessage,
      detail: err?.detail 
    });
  }
};

export const preallocateTransaction = async (req: Request, res: Response) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const result = await preallocateTransactionService(items);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ message: err?.message || 'Failed to preallocate transaction' });
  }
};