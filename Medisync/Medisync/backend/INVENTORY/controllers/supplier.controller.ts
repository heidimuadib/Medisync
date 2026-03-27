import { Request, Response } from 'express';
import * as SupplierModel from '../models/inventorySupplier.model.js';
import { socketService } from '../../src/services/socket.service.js';

export const createSupplier = async (req: Request, res: Response) => {
  try {
    const supplier = await SupplierModel.createSupplier(req.body);
    try { socketService.emitGlobal('inventory:updated', { ts: Date.now() }); } catch {}
    res.status(201).json(supplier);
  } catch (error: any) {
    res.status(400).json({ message: 'Failed to create supplier', error: error.message });
  }
};

export const listSuppliers = async (_req: Request, res: Response) => {
  try {
    const suppliers = await SupplierModel.listSuppliers();
    res.json(suppliers);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch suppliers', error: error.message });
  }
};

export const updateSupplier = async (req: Request, res: Response) => {
  try {
    const updated = await SupplierModel.updateSupplier(req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: 'Supplier not found or no changes' });
    try { socketService.emitGlobal('inventory:updated', { ts: Date.now() }); } catch {}
    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ message: 'Failed to update supplier', error: error.message });
  }
};

export const deleteSupplier = async (req: Request, res: Response) => {
  try {
    await SupplierModel.deleteSupplier(req.params.id);
    try { socketService.emitGlobal('inventory:updated', { ts: Date.now() }); } catch {}
    res.status(204).send();
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to delete supplier', error: error.message });
  }
};

export const toggleSupplierActive = async (req: Request, res: Response) => {
  try {
    const updated = await SupplierModel.toggleSupplierActive(req.params.id);
    if (!updated) return res.status(404).json({ message: 'Supplier not found' });
    try { socketService.emitGlobal('inventory:updated', { ts: Date.now() }); } catch {}
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to toggle supplier status', error: error.message });
  }
};
