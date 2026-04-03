import { pool } from '../../src/config/database.js';
import { socketService } from '../../src/services/socket.service.js';

// Schema-Sync: Ensure POS tables have status and cost_price columns
async function syncPOSSchema() {
  try {
    // Add status to pos_sales
    await pool.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pos_sales' AND column_name = 'status') THEN
          ALTER TABLE pos_sales ADD COLUMN status VARCHAR(20) DEFAULT 'COMPLETED';
        END IF;
      END $$;
    `);

    // Add cost_price to pos_sales_items
    await pool.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pos_sales_items' AND column_name = 'cost_price') THEN
          ALTER TABLE pos_sales_items ADD COLUMN cost_price NUMERIC(10, 2);
          
          -- Backfill cost_price from inventory_products for existing items
          UPDATE pos_sales_items si
          SET cost_price = p.cost_price
          FROM inventory_products p
          WHERE si.product_id = p.id AND si.cost_price IS NULL;
        END IF;
      END $$;
    `);
    console.log('POS Schema Sync: Status and Cost Price columns ensured.');
  } catch (err) {
    console.error('POS Schema Sync Failed:', err);
  }
}

// Initial sync
syncPOSSchema();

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

export async function processPaymentService(transaction: any) {
  // transaction: { transactionNumber, patientId, cashierId, subtotal, discountAmount, discountType, vatAmount, totalAmount, paymentMethod, paymentReference, cashReceived, changeGiven, status, notes, items: [ { productId, productName, quantity, unitPrice, lineTotal, batchNo } ] }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const {
      totalAmount,
      paymentMethod = 'cash',
      cashReceived,
      changeGiven = 0,
      cashierId,
      items
    } = transaction;
    
    // Validate cashierId exists
    if (!cashierId) {
      await client.query('ROLLBACK');
      throw new Error('Cashier ID is required for POS transactions');
    }
    
    // Verify user exists in database and is active
    const userCheck = await client.query(
      `SELECT id, email, role, is_active FROM users WHERE id = $1`,
      [cashierId]
    );
    
    if (userCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      throw new Error(`Invalid cashier ID: ${cashierId}. User does not exist in database. Please log out and log in again.`);
    }
    
    const user = userCheck.rows[0];
    if (!user.is_active) {
      await client.query('ROLLBACK');
      throw new Error(`User account is deactivated. Please contact administrator.`);
    }
    
    // Insert header (pos_sales)
    const saleResult = await client.query(
      `INSERT INTO pos_sales (
        sale_date, total_amount, payment_type, cash_received, change_given, created_by
      ) VALUES (
        NOW(), $1, $2, $3, $4, $5
      ) RETURNING id`,
      [totalAmount, paymentMethod, cashReceived, changeGiven, cashierId]
    );
    
    const saleId = saleResult.rows[0].id;
    
    // Process each item: insert line item and update stock
    for (const item of items) {
      if (item.batchNo) {
        // Manual batch override - single batch allocation
        // Insert line item
      await client.query(
          `INSERT INTO pos_sales_items (
            sale_id, product_id, batch_no, quantity, sell_price, subtotal, cost_price
        ) VALUES (
            $1, $2, $3, $4, $5, $6, $7
        )`,
        [
            saleId,
          item.productId,
            item.batchNo,
          item.quantity,
          item.unitPrice,
            item.lineTotal,
          item.costPrice || null // Use costPrice from frontend if provided
        ]
      );
      
        // Decrement from specific batch
        const result = await client.query(
          `UPDATE inventory_stock_items 
           SET quantity_on_hand = GREATEST(0, quantity_on_hand - $1), last_updated = NOW() 
           WHERE product_id = $2 AND batch_no = $3 AND quantity_on_hand >= $1
           RETURNING id, batch_no, quantity_on_hand`,
          [item.quantity, item.productId, item.batchNo]
        );
        if (result.rows.length === 0) {
          await client.query('ROLLBACK');
          throw new Error(`Insufficient quantity in batch ${item.batchNo} for product ${item.productName || item.productId}`);
        }
      } else {
        // FEFO: First Expiry First Out with multi-batch allocation
        // Get batches ordered by expiry
        const batchesResult = await client.query(
          `SELECT id, batch_no, quantity_on_hand 
           FROM inventory_stock_items 
           WHERE product_id = $1 AND quantity_on_hand > 0 
           ORDER BY 
             CASE WHEN next_expiry IS NULL THEN 1 ELSE 0 END,
             next_expiry ASC NULLS LAST
           FOR UPDATE`,
          [item.productId]
        );
        
        if (batchesResult.rows.length === 0) {
          await client.query('ROLLBACK');
          throw new Error(`No stock available for product ${item.productName || item.productId}`);
        }
        
        // Calculate total available stock
        const totalAvailable = batchesResult.rows.reduce((sum, row) => sum + parseInt(row.quantity_on_hand, 10), 0);
        if (totalAvailable < item.quantity) {
          await client.query('ROLLBACK');
          throw new Error(`Insufficient stock. Available: ${totalAvailable}, Requested: ${item.quantity}`);
        }
        
        // Allocate from batches in FEFO order and create line items
        let remainingQty = item.quantity;
        const unitPrice = item.unitPrice;
        
        for (const batch of batchesResult.rows) {
          if (remainingQty <= 0) break;
          
          const batchQty = parseInt(batch.quantity_on_hand, 10);
          const decrementAmount = Math.min(remainingQty, batchQty);
          
          // Insert line item for this batch allocation
          const lineSubtotal = decrementAmount * unitPrice;
          await client.query(
            `INSERT INTO pos_sales_items (
              sale_id, product_id, batch_no, quantity, sell_price, subtotal, cost_price
            ) VALUES (
              $1, $2, $3, $4, $5, $6, $7
            )`,
            [
              saleId,
              item.productId,
              batch.batch_no,
              decrementAmount,
              unitPrice,
              lineSubtotal,
              batch.cost_price // Actual cost captured at time of sale
            ]
          );
          
          // Decrement from batch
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
          await client.query('ROLLBACK');
          throw new Error(`Failed to fully allocate stock. Remaining: ${remainingQty}`);
        }
      }
    }
    
    await client.query('COMMIT');
    try {
      socketService.emitGlobal('inventory:updated', { ts: Date.now() });
      socketService.emitGlobal('pos:updated', { ts: Date.now() });
    } catch (socketError) {
      console.error('Socket emission failed', socketError);
    }
    return { success: true, saleId };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
