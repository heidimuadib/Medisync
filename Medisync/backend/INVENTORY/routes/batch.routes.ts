import { Router } from 'express';
import * as batchController from '../controllers/batch.controller';

const router = Router();

router.post('/', batchController.createBatch);
router.get('/product/:product_id', batchController.listBatchesByProduct);
router.put('/:id', batchController.updateBatch);
router.delete('/:id', batchController.deleteBatch);

export default router;
