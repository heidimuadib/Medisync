import { Request, Response } from 'express';
import { pool } from '../../src/config/database.js';

// Get sales history with pagination, filters
export const getSalesHistory = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = (page - 1) * limit;
    
    // Get user role and ID from authenticated request
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;
    const canSeeAllSales = userRole === 'ADMIN' || userRole === 'SUPERADMIN';
    
    // Filters
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const productId = req.query.productId as string;
    const cashierId = req.query.cashierId as string; // For admin filtering by specific cashier
    const paymentType = req.query.paymentType as string;
    const searchTerm = req.query.search as string;
    
    // Build WHERE clause
    const conditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;
    
    // Role-based filtering: ADMIN/SUPERADMIN see all; others see only their own
    if (!canSeeAllSales && userId) {
      conditions.push(`s.created_by = $${paramIndex}`);
      params.push(userId);
      paramIndex++;
    }
    
    // Admin/Superadmin can filter by specific cashier
    if (canSeeAllSales && cashierId) {
      conditions.push(`s.created_by = $${paramIndex}`);
      params.push(cashierId);
      paramIndex++;
    }
    
    if (startDate) {
      conditions.push(`DATE(s.sale_date) >= $${paramIndex}`);
      params.push(startDate);
      paramIndex++;
    }
    
    if (endDate) {
      conditions.push(`DATE(s.sale_date) <= $${paramIndex}`);
      params.push(endDate);
      paramIndex++;
    }
    
    if (productId) {
      conditions.push(`EXISTS (SELECT 1 FROM pos_sales_items si WHERE si.sale_id = s.id AND si.product_id = $${paramIndex})`);
      params.push(productId);
      paramIndex++;
    }
    
    if (paymentType) {
      conditions.push(`LOWER(s.payment_type) = LOWER($${paramIndex})`);
      params.push(paymentType);
      paramIndex++;
    }
    
    if (searchTerm) {
      conditions.push(`(
        s.id::text ILIKE $${paramIndex} OR 
        u.email ILIKE $${paramIndex} OR
        COALESCE(st.first_name || ' ' || st.last_name, u.email) ILIKE $${paramIndex}
      )`);
      params.push(`%${searchTerm}%`);
      paramIndex++;
    }
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    // Count total for pagination
    const countQuery = `
      SELECT COUNT(DISTINCT s.id) as total
      FROM pos_sales s
      JOIN users u ON s.created_by = u.id
      LEFT JOIN staff st ON u.id = st.user_id
      ${whereClause}
    `;
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].total || '0');
    
    // Get sales
    const salesQuery = `
      SELECT 
        s.id,
        s.sale_date,
        s.total_amount,
        s.payment_type,
        s.cash_received,
        s.change_given,
        s.created_by,
        COALESCE(st.first_name || ' ' || st.last_name, u.email) as cashier_name,
        u.email as cashier_email
      FROM pos_sales s
      JOIN users u ON s.created_by = u.id
      LEFT JOIN staff st ON u.id = st.user_id
      ${whereClause}
      ORDER BY s.sale_date DESC, s.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    
    const salesResult = await pool.query(salesQuery, [...params, limit, offset]);
    
    const sales = salesResult.rows.map(row => ({
      id: row.id,
      saleDate: row.sale_date,
      totalAmount: parseFloat(row.total_amount || 0),
      paymentType: row.payment_type,
      cashReceived: parseFloat(row.cash_received || 0),
      changeGiven: parseFloat(row.change_given || 0),
      cashierId: row.created_by,
      cashierName: row.cashier_name,
      cashierEmail: row.cashier_email,
    }));
    
    res.json({
      sales,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error: any) {
    console.error('Error fetching sales history:', error);
    res.status(500).json({ message: 'Failed to fetch sales history', error: error.message });
  }
};

// Get sale details with line items
export const getSaleDetails = async (req: Request, res: Response) => {
  try {
    const saleId = req.params.id;
    
    // Get sale header
    const saleQuery = `
      SELECT 
        s.id,
        s.sale_date,
        s.total_amount,
        s.payment_type,
        s.cash_received,
        s.change_given,
        s.created_by,
        COALESCE(st.first_name || ' ' || st.last_name, u.email) as cashier_name,
        u.email as cashier_email
      FROM pos_sales s
      JOIN users u ON s.created_by = u.id
      LEFT JOIN staff st ON u.id = st.user_id
      WHERE s.id = $1
    `;
    const saleResult = await pool.query(saleQuery, [saleId]);
    
    if (saleResult.rows.length === 0) {
      return res.status(404).json({ message: 'Sale not found' });
    }
    
    const sale = saleResult.rows[0];
    
    // Get line items
    const itemsQuery = `
      SELECT 
        si.id,
        si.product_id,
        si.batch_no,
        si.quantity,
        si.sell_price,
        si.subtotal,
        p.brand_name as product_name,
        p.generic_name,
        p.code as product_code
      FROM pos_sales_items si
      LEFT JOIN inventory_products p ON si.product_id = p.id
      WHERE si.sale_id = $1
      ORDER BY si.created_at ASC
    `;
    const itemsResult = await pool.query(itemsQuery, [saleId]);
    
    const items = itemsResult.rows.map(row => ({
      id: row.id,
      productId: row.product_id,
      productName: row.product_name || 'Unknown Product',
      genericName: row.generic_name,
      productCode: row.product_code,
      batchNo: row.batch_no,
      quantity: parseInt(row.quantity || 0),
      sellPrice: parseFloat(row.sell_price || 0),
      subtotal: parseFloat(row.subtotal || 0),
    }));
    
    res.json({
      sale: {
        id: sale.id,
        saleDate: sale.sale_date,
        totalAmount: parseFloat(sale.total_amount || 0),
        paymentType: sale.payment_type,
        cashReceived: parseFloat(sale.cash_received || 0),
        changeGiven: parseFloat(sale.change_given || 0),
        cashierId: sale.created_by,
        cashierName: sale.cashier_name,
        cashierEmail: sale.cashier_email,
      },
      items
    });
  } catch (error: any) {
    console.error('Error fetching sale details:', error);
    res.status(500).json({ message: 'Failed to fetch sale details', error: error.message });
  }
};

