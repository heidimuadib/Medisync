import * as BatchModel from '../models/inventoryBatch.model.js';

// Batch operations now read from inventory_receive_stock_items
export const listBatchesByProduct = BatchModel.listBatchesByProduct;
export const getBatchById = BatchModel.getBatchById;

// Note: Batch creation/update/deletion is now handled through receive stock transactions
// Use the receive stock endpoints to manage batches
