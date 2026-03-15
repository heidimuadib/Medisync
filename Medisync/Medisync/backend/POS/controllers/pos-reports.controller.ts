import { Request, Response } from 'express';
import { pool } from '../../src/config/database.js';

// Get sales by product
export const getSalesByProduct = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;
    const canSeeAllSales = userRole === 'ADMIN' || userRole === 'SUPERADMIN';
    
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
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    const query = `
      SELECT 
        p.category,
        COUNT(DISTINCT si.sale_id) as transaction_count,
        COUNT(DISTINCT si.product_id) as product_count,
        SUM(si.quantity) as total_quantity,
        SUM(si.subtotal) as total_revenue,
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
        SUM(s.total_amount) as total_revenue,
        AVG(s.total_amount) as avg_transaction_value,
        COUNT(DISTINCT s.created_by) as cashier_count
      FROM pos_sales s
      ${whereClause}
      GROUP BY ${dateGrouping}
      ORDER BY period_start DESC
      LIMIT 100
    `;
    
    const result = await pool.query(query, params);
    
    res.json(result.rows.map(row => ({
      periodStart: row.period_start,
      periodLabel: row.period_label,
      transactionCount: parseInt(row.transaction_count || 0),
      totalRevenue: parseFloat(row.total_revenue || 0),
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

