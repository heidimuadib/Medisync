import { pool } from '../../src/config/database';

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

export async function processPaymentService(transaction: any) {
  // transaction: { transactionNumber, patientId, cashierId, subtotal, discountAmount, discountType, vatAmount, totalAmount, paymentMethod, paymentReference, cashReceived, changeGiven, status, notes, items: [ { productId, productName, quantity, unitPrice, lineTotal, batchId } ] }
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
          transaction_number, patient_id, cashier_id, subtotal, discount_amount, discount_type, vat_amount, total_amount, payment_method, payment_reference, cash_received, change_given, status, notes, product_id, product_name, quantity, unit_price, line_total, batch_id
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
          item.batchId || null
        ]
      );
      // Decrement product stock
      await client.query(
        `UPDATE inventory_products SET qty_on_hand = qty_on_hand - $1 WHERE id = $2`,
        [item.quantity, item.productId]
      );
      // If batchId is present, decrement batch stock too
      if (item.batchId) {
        await client.query(
          `UPDATE inventory_product_batches SET quantity = quantity - $1 WHERE id = $2`,
          [item.quantity, item.batchId]
        );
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
