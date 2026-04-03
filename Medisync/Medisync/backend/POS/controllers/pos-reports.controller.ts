import { Request, Response } from 'express';
import { pool } from '../../src/config/database.js';

// Get sales by product
export const getSalesByProduct = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;
    const canSeeAllSales = userRole === 'ADMIN' || userRole === 'SUPERADMIN';
    const cashierId = req.query.cashierId as string;
    
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const limit = parseInt(req.query.limit as string) || 50;
    
    // Build filters
    const conditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;
    
    // Role-based filtering: ADMIN/SUPERADMIN see all; others see only their own
    if (!canSeeAllSales && userId) {
      conditions.push(`s.created_by = $${paramIndex}`);
      params.push(userId);
      paramIndex++;
    } else if (canSeeAllSales && cashierId && cashierId !== 'all') {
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
    
    conditions.push(`s.status != 'VOIDED'`);
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    const query = `
      SELECT 
        p.id as product_id,
        p.brand_name as product_name,
        p.generic_name,
        p.category,
        p.subcategory,
        COUNT(DISTINCT si.sale_id) as times_sold,
        SUM(si.quantity) as total_quantity,
        SUM(si.subtotal) as total_revenue,
        COALESCE(SUM(si.subtotal - (COALESCE(si.cost_price, 0) * si.quantity)), 0) as total_profit,
        AVG(si.sell_price) as avg_sell_price,
        MIN(si.sell_price) as min_sell_price,
        MAX(si.sell_price) as max_sell_price
      FROM pos_sales_items si
      JOIN pos_sales s ON si.sale_id = s.id
      JOIN inventory_products p ON si.product_id = p.id
      ${whereClause}
      GROUP BY p.id, p.brand_name, p.generic_name, p.category, p.subcategory
      ORDER BY total_revenue DESC
      LIMIT $${paramIndex}
    `;
    
    params.push(limit);
    
    const result = await pool.query(query, params);
    
    res.json(result.rows.map(row => ({
      productId: row.product_id,
      productName: row.product_name,
      genericName: row.generic_name,
      category: row.category,
      subcategory: row.subcategory,
      timesSold: parseInt(row.times_sold || 0),
      totalQuantity: parseInt(row.total_quantity || 0),
      totalRevenue: parseFloat(row.total_revenue || 0),
      totalProfit: parseFloat(row.total_profit || 0),
      avgSellPrice: parseFloat(row.avg_sell_price || 0),
      minSellPrice: parseFloat(row.min_sell_price || 0),
      maxSellPrice: parseFloat(row.max_sell_price || 0),
    })));
  } catch (error: any) {
    console.error('Error fetching sales by product:', error);
    res.status(500).json({ message: 'Failed to fetch sales by product', error: error.message });
  }
};

// Get sales by category
export const getSalesByCategory = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;
    const canSeeAllSales = userRole === 'ADMIN' || userRole === 'SUPERADMIN';
    const cashierId = req.query.cashierId as string;
    
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    
    // Build filters
    const conditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;
    
    // Role-based filtering: ADMIN/SUPERADMIN see all; others see only their own
    if (!canSeeAllSales && userId) {
      conditions.push(`s.created_by = $${paramIndex}`);
      params.push(userId);
      paramIndex++;
    } else if (canSeeAllSales && cashierId && cashierId !== 'all') {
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
    
    conditions.push(`s.status != 'VOIDED'`);
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    const query = `
      SELECT 
        p.category,
        COUNT(DISTINCT si.sale_id) as transaction_count,
        COUNT(DISTINCT si.product_id) as product_count,
        SUM(si.quantity) as total_quantity,
        SUM(si.subtotal) as total_revenue,
        COALESCE(SUM(si.subtotal - (COALESCE(si.cost_price, 0) * si.quantity)), 0) as total_profit,
        AVG(si.subtotal) as avg_transaction_value
      FROM pos_sales_items si
      JOIN pos_sales s ON si.sale_id = s.id
      JOIN inventory_products p ON si.product_id = p.id
      ${whereClause}
      GROUP BY p.category
      ORDER BY total_revenue DESC
    `;
    
    const result = await pool.query(query, params);
    
    res.json(result.rows.map(row => ({
      category: row.category || 'Uncategorized',
      transactionCount: parseInt(row.transaction_count || 0),
      productCount: parseInt(row.product_count || 0),
      totalQuantity: parseInt(row.total_quantity || 0),
      totalRevenue: parseFloat(row.total_revenue || 0),
      totalProfit: parseFloat(row.total_profit || 0),
      avgTransactionValue: parseFloat(row.avg_transaction_value || 0),
    })));
  } catch (error: any) {
    console.error('Error fetching sales by category:', error);
    res.status(500).json({ message: 'Failed to fetch sales by category', error: error.message });
  }
};

// Get sales by time period (daily, weekly, monthly)
export const getSalesByTimePeriod = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;
    const canSeeAllSales = userRole === 'ADMIN' || userRole === 'SUPERADMIN';
    const cashierId = req.query.cashierId as string;
    const period = (req.query.period as string) || 'daily'; // daily, weekly, monthly
    
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    
    // Build filters
    const conditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;
    
    // Role-based filtering: ADMIN/SUPERADMIN see all; others see only their own
    if (!canSeeAllSales && userId) {
      conditions.push(`s.created_by = $${paramIndex}`);
      params.push(userId);
      paramIndex++;
    } else if (canSeeAllSales && cashierId && cashierId !== 'all') {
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
    
    conditions.push(`s.status != 'VOIDED'`);
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    // Determine date grouping based on period
    let dateGrouping = '';
    let dateLabel = '';
    
    switch (period) {
      case 'weekly':
        dateGrouping = `DATE_TRUNC('week', s.sale_date)`;
        dateLabel = `TO_CHAR(${dateGrouping}, 'YYYY-MM-DD') || ' to ' || TO_CHAR(${dateGrouping} + INTERVAL '6 days', 'YYYY-MM-DD')`;
        break;
      case 'monthly':
        dateGrouping = `DATE_TRUNC('month', s.sale_date)`;
        dateLabel = `TO_CHAR(${dateGrouping}, 'YYYY-MM')`;
        break;
      default: // daily
        dateGrouping = `DATE(s.sale_date)`;
        dateLabel = `TO_CHAR(${dateGrouping}, 'YYYY-MM-DD')`;
    }
    
    const query = `
      SELECT 
        ${dateGrouping} as period_start,
        ${dateLabel} as period_label,
        COUNT(DISTINCT s.id) as transaction_count,
        SUM(si.subtotal) as total_revenue,
        COALESCE(SUM(si.subtotal - (COALESCE(si.cost_price, 0) * si.quantity)), 0) as total_profit,
        AVG(s.total_amount) as avg_transaction_value,
        COUNT(DISTINCT s.created_by) as cashier_count
      FROM pos_sales s
      JOIN pos_sales_items si ON s.id = si.sale_id
      ${whereClause}
      GROUP BY ${dateGrouping}, ${dateLabel}
      ORDER BY period_start DESC
      LIMIT 100
    `;
    
    const result = await pool.query(query, params);
    
    res.json(result.rows.map(row => ({
      periodStart: row.period_start,
      periodLabel: row.period_label,
      transactionCount: parseInt(row.transaction_count || 0),
      totalRevenue: parseFloat(row.total_revenue || 0),
      totalProfit: parseFloat(row.total_profit || 0),
      avgTransactionValue: parseFloat(row.avg_transaction_value || 0),
      cashierCount: parseInt(row.cashier_count || 0),
    })));
  } catch (error: any) {
    console.error('Error fetching sales by time period:', error);
    res.status(500).json({ message: 'Failed to fetch sales by time period', error: error.message });
  }
};

// Get subcategory breakdown for a category
export const getSalesBySubcategory = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;
    const canSeeAllSales = userRole === 'ADMIN' || userRole === 'SUPERADMIN';
    const cashierId = req.query.cashierId as string;
    const category = req.query.category as string;
    
    if (!category) {
      return res.status(400).json({ message: 'Category parameter is required' });
    }
    
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    
    // Build filters
    const conditions: string[] = [`p.category = $1`];
    const params: any[] = [category];
    let paramIndex = 2;
    
    // Role-based filtering: ADMIN/SUPERADMIN see all; others see only their own
    if (!canSeeAllSales && userId) {
      conditions.push(`s.created_by = $${paramIndex}`);
      params.push(userId);
      paramIndex++;
    } else if (canSeeAllSales && cashierId && cashierId !== 'all') {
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
    
    conditions.push(`s.status != 'VOIDED'`);
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    const query = `
      SELECT 
        p.subcategory,
        COUNT(DISTINCT si.sale_id) as transaction_count,
        COUNT(DISTINCT si.product_id) as product_count,
        SUM(si.quantity) as total_quantity,
        SUM(si.subtotal) as total_revenue
      FROM pos_sales_items si
      JOIN pos_sales s ON si.sale_id = s.id
      JOIN inventory_products p ON si.product_id = p.id
      ${whereClause}
      GROUP BY p.subcategory
      ORDER BY total_revenue DESC
    `;
    
    const result = await pool.query(query, params);
    
    res.json(result.rows.map(row => ({
      subcategory: row.subcategory || 'Uncategorized',
      transactionCount: parseInt(row.transaction_count || 0),
      productCount: parseInt(row.product_count || 0),
      totalQuantity: parseInt(row.total_quantity || 0),
      totalRevenue: parseFloat(row.total_revenue || 0),
    })));
  } catch (error: any) {
    console.error('Error fetching sales by subcategory:', error);
    res.status(500).json({ message: 'Failed to fetch sales by subcategory', error: error.message });
  }
};

// Get hourly sales distribution
export const getHourlySales = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;
    const canSeeAllSales = userRole === 'ADMIN' || userRole === 'SUPERADMIN';
    const cashierId = req.query.cashierId as string;
    
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    
    // Build filters
    const conditions: string[] = [`s.status != 'VOIDED'`];
    const params: any[] = [];
    let paramIndex = 1;
    
    if (!canSeeAllSales && userId) {
      conditions.push(`s.created_by = $${paramIndex}`);
      params.push(userId);
      paramIndex++;
    } else if (canSeeAllSales && cashierId && cashierId !== 'all') {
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
    
    const whereClause = `WHERE ${conditions.join(' AND ')}`;
    
    const query = `
      SELECT 
        EXTRACT(HOUR FROM s.sale_date) as sale_hour,
        COUNT(DISTINCT s.id) as transaction_count,
        SUM(s.total_amount) as total_revenue
      FROM pos_sales s
      ${whereClause}
      GROUP BY sale_hour
      ORDER BY sale_hour ASC
    `;
    
    const result = await pool.query(query, params);
    
    // Map to all 24 hours to ensure no gaps
    const hourlyData = Array.from({ length: 24 }, (_, i) => {
      const row = result.rows.find(r => parseInt(r.sale_hour) === i);
      return {
        hour: i,
        label: `${String(i).padStart(2, '0')}:00`,
        transactionCount: parseInt(row?.transaction_count || 0),
        totalRevenue: parseFloat(row?.total_revenue || 0)
      };
    });
    
    res.json(hourlyData);
  } catch (error: any) {
    console.error('Error fetching hourly sales:', error);
    res.status(500).json({ message: 'Failed to fetch hourly sales', error: error.message });
  }
};
// Get inventory alerts (low stock and near expiry)
export const getInventoryAlerts = async (req: Request, res: Response) => {
  try {
    // 1. Get low stock items
    const lowStockQuery = `
      SELECT 
        p.id, 
        p.name, 
        p.generic_name as "genericName", 
        SUM(si.quantity_on_hand) as "totalStock"
      FROM inventory_products p
      JOIN inventory_stock_items si ON p.id = si.product_id
      GROUP BY p.id, p.name, p.generic_name
      HAVING SUM(si.quantity_on_hand) < 20
      ORDER BY SUM(si.quantity_on_hand) ASC
      LIMIT 10
    `;
    
    const lowStockResult = await pool.query(lowStockQuery);

    // 2. Get near expiry items (next 60 days)
    const nearExpiryQuery = `
      SELECT 
        p.name, 
        si.batch_no as "batchNo", 
        si.next_expiry as "expiryDate", 
        si.quantity_on_hand as "quantity"
      FROM inventory_stock_items si
      JOIN inventory_products p ON si.product_id = p.id
      WHERE si.next_expiry IS NOT NULL 
      AND si.next_expiry <= NOW() + interval '60 days'
      AND si.quantity_on_hand > 0
      ORDER BY si.next_expiry ASC
      LIMIT 10
    `;
    
    const nearExpiryResult = await pool.query(nearExpiryQuery);

    res.json({
      lowStock: lowStockResult.rows.map(r => ({
        ...r,
        totalStock: parseFloat(r.totalStock)
      })),
      nearExpiry: nearExpiryResult.rows.map(r => ({
        ...r,
        quantity: parseFloat(r.quantity)
      }))
    });
  } catch (error: any) {
    console.error('Error fetching inventory alerts:', error);
    res.status(500).json({ message: 'Failed to fetch inventory alerts', error: error.message });
  }
};
