import { pool } from '../../src/config/database';
import { PoolClient } from 'pg';

// Service functions for POS business logic
export function searchProductsService(query: string) {
  // TODO: Implement search logic
  return [];
}

export function getStockLevelService(productId: string) {
  // TODO: Implement stock lookup
  return 0;
}

export function getPatientService(patientId: string) {
  // TODO: Implement patient lookup
  return null;
}

type BatchRow = {
  id: string;
  batch_no: string | null;
  quantity_on_hand: number;
  next_expiry: Date | null;
  cost_price: number | null;
};

export async function preallocateTransactionService(items: Array<{ productId: string; quantity: number; productName?: string }>) {
  const results: Array<{
    productId: string;
    productName?: string;
    sellPrice: number;
    requested: number;
    totalAvailable: number;
    allocations: Array<{ batchNo: string | null; quantity: number; costPrice: number | null; expiry: Date | null; costExceedsSell: boolean }>;
    mixedCost: boolean;
    needsMultipleBatches: boolean;
    hasCostPriceWarning: boolean;
  }> = [];

  for (const item of items) {
    const { productId, quantity } = item;
    
    // Get product sell_price
    const productResult = await pool.query(
      `SELECT sell_price FROM inventory_products WHERE id = $1`,
      [productId]
    );
    
    if (productResult.rows.length === 0) {
      continue; // Skip if product not found
    }
    
    const sellPrice = Number(productResult.rows[0].sell_price || 0);
    
    const { rows } = await pool.query<BatchRow>(
      `SELECT id, batch_no, quantity_on_hand, next_expiry, cost_price
       FROM inventory_stock_items
       WHERE product_id = $1 AND quantity_on_hand > 0
       ORDER BY CASE WHEN next_expiry IS NULL THEN 1 ELSE 0 END, next_expiry ASC NULLS LAST`,
      [productId]
    );

    const totalAvailable = rows.reduce((sum, r) => sum + Number(r.quantity_on_hand || 0), 0);
    let remaining = quantity;
    const allocations: Array<{ batchNo: string | null; quantity: number; costPrice: number | null; expiry: Date | null; costExceedsSell: boolean }> = [];
    let hasCostPriceWarning = false;

    for (const r of rows) {
      if (remaining <= 0) break;
      const take = Math.min(remaining, Number(r.quantity_on_hand || 0));
      if (take > 0) {
        const costPrice = r.cost_price ? Number(r.cost_price) : null;
        const costExceedsSell = costPrice !== null && costPrice > sellPrice;
        if (costExceedsSell) {
          hasCostPriceWarning = true;
        }
        allocations.push({ 
          batchNo: r.batch_no, 
          quantity: take, 
          costPrice: costPrice, 
          expiry: r.next_expiry,
          costExceedsSell
        });
        remaining -= take;
      }
    }

    const uniqueCosts = Array.from(new Set(allocations.map(a => (a.costPrice == null ? 'NULL' : a.costPrice.toString()))));
    const mixedCost = uniqueCosts.length > 1;
    const needsMultipleBatches = allocations.length > 1;

    results.push({
      productId,
      productName: item.productName,
      sellPrice,
      requested: quantity,
      totalAvailable,
      allocations,
      mixedCost,
      needsMultipleBatches,
      hasCostPriceWarning,
    });
  }

  return { items: results };
}

/**
 * Decrement stock using FEFO (First Expiry First Out) logic
 * This function allocates quantity from batches ordered by expiry date (earliest first)
 */
async function decrementStockFEFO(client: PoolClient, productId: string, quantity: number): Promise<void> {
  let remainingQty = quantity;
  
  // Get all batches for this product ordered by expiry date (FEFO - First Expiry First Out)
  // NULL expiry dates come last
  const batchesResult = await client.query(
    `SELECT id, batch_no, quantity_on_hand, next_expiry 
     FROM inventory_stock_items 
     WHERE product_id = $1 AND quantity_on_hand > 0 
     ORDER BY 
       CASE WHEN next_expiry IS NULL THEN 1 ELSE 0 END,
       next_expiry ASC NULLS LAST
     FOR UPDATE`,
    [productId]
  );
  
  if (batchesResult.rows.length === 0) {
    throw new Error(`No stock available for product ${productId}`);
  }
  
  // Calculate total available stock
  const totalAvailable = batchesResult.rows.reduce((sum, row) => sum + parseInt(row.quantity_on_hand, 10), 0);
  
  if (totalAvailable < quantity) {
    throw new Error(`Insufficient stock. Available: ${totalAvailable}, Requested: ${quantity}`);
  }
  
  // Decrement from batches in FEFO order
  for (const batch of batchesResult.rows) {
    if (remainingQty <= 0) break;
    
    const batchQty = parseInt(batch.quantity_on_hand, 10);
    const decrementAmount = Math.min(remainingQty, batchQty);
    
    // Update the batch
    await client.query(
      `UPDATE inventory_stock_items 
       SET quantity_on_hand = GREATEST(0, quantity_on_hand - $1), 
           last_updated = NOW() 
       WHERE id = $2`,
      [decrementAmount, batch.id]
    );
    
    remainingQty -= decrementAmount;
  }
  
  if (remainingQty > 0) {
    throw new Error(`Failed to fully allocate stock. Remaining: ${remainingQty}`);
  }
}

export async function processPaymentService(transaction: any) {
  // transaction: { transactionNumber, patientId, cashierId, subtotal, discountAmount, discountType, vatAmount, totalAmount, paymentMethod, paymentReference, cashReceived, changeGiven, status, notes, items: [ { productId, productName, quantity, unitPrice, lineTotal, batchNo } ] }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const {
      transactionNumber,
      patientId,
      cashierId,
      subtotal,
      discountAmount,
      discountType,
      vatAmount,
      totalAmount,
      paymentMethod,
      paymentReference,
      cashReceived,
      changeGiven,
      status = 'COMPLETED',
      notes = null,
      items
    } = transaction;
    
    for (const item of items) {
      await client.query(
        `INSERT INTO pos_sales (
          transaction_number, patient_id, cashier_id, subtotal, discount_amount, discount_type, vat_amount, total_amount, payment_method, payment_reference, cash_received, change_given, status, notes, product_id, product_name, quantity, unit_price, line_total, batch_no
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20
        )`,
        [
          transactionNumber,
          patientId,
          cashierId,
          subtotal,
          discountAmount,
          discountType,
          vatAmount,
          totalAmount,
          paymentMethod,
          paymentReference,
          cashReceived,
          changeGiven,
          status,
          notes,
          item.productId,
          item.productName,
          item.quantity,
          item.unitPrice,
          item.lineTotal,
          item.batchNo || null
        ]
      );
      
      // FEFO Batch Allocation Logic
      if (item.batchNo) {
        // Manual batch override - decrement from specific batch
        const result = await client.query(
          `UPDATE inventory_stock_items 
           SET quantity_on_hand = GREATEST(0, quantity_on_hand - $1), last_updated = NOW() 
           WHERE product_id = $2 AND batch_no = $3 AND quantity_on_hand >= $1
           RETURNING id, batch_no, quantity_on_hand`,
          [item.quantity, item.productId, item.batchNo]
        );
        if (result.rows.length === 0) {
          await client.query('ROLLBACK');
          throw new Error(`Insufficient quantity in batch ${item.batchNo} for product ${item.productName}`);
        }
      } else {
        // FEFO: First Expiry First Out with multi-batch allocation
        await decrementStockFEFO(client, item.productId, item.quantity);
      }
    }
    
    await client.query('COMMIT');
    return { success: true, transactionNumber };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
