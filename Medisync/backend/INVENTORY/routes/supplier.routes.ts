import { Router } from 'express';
import * as supplierController from '../controllers/supplier.controller';

const router = Router();

router.post('/', supplierController.createSupplier);
router.get('/', supplierController.listSuppliers);
router.put('/:id', supplierController.updateSupplier);
router.delete('/:id', supplierController.deleteSupplier);

export default router;
