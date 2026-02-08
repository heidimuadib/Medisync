import { Router } from 'express';
import * as stockMovementController from '../controllers/stockMovement.controller.js';

const router = Router();

router.post('/', stockMovementController.createStockMovement);
router.get('/product/:product_id', stockMovementController.listStockMovementsByProduct);
router.get('/batch/:batch_id', stockMovementController.listStockMovementsByBatch);

export default router;
