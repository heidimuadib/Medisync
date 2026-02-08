import { Router } from 'express';
import * as supplierController from '../controllers/supplier.controller.js';
import { protect } from '../../src/api/middleware/auth.middleware.js';

const router = Router();

router.post('/', protect, supplierController.createSupplier);
router.get('/', protect, supplierController.listSuppliers);
router.put('/:id', protect, supplierController.updateSupplier);
router.patch('/:id/toggle-active', protect, supplierController.toggleSupplierActive);
router.delete('/:id', protect, supplierController.deleteSupplier);

export default router;
