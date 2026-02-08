import { Router } from 'express';
import * as batchController from '../controllers/batch.controller.js';

const router = Router();

// List batches for a product (reads from inventory_receive_stock_items)
router.get('/product/:product_id', batchController.listBatchesByProduct);

// Get batch details by id (from inventory_receive_stock_items)
router.get('/:id', batchController.getBatchById);

// Note: Batch creation/update/deletion is now handled through receive stock transactions
// Use the receive stock endpoints to manage batches as part of receiving operations

export default router;
