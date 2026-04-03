import { Request, Response } from 'express';
import { pool } from '../../src/config/database.js';

// Get sales statistics and insights
export const getSalesStats = async (req: Request, res: Response) => {
  try {
    // Get user role and ID from authenticated request
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;
    const canSeeAllSales = userRole === 'ADMIN' || userRole === 'SUPERADMIN' || userRole === 'POS_ADMIN' || userRole === 'INVENTORY_ADMIN';
    
    // Filters
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    
    // Build date filter
    const dateConditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;
    
    if (startDate) {
      dateConditions.push(`DATE(s.sale_date) >= $${paramIndex}`);
      params.push(startDate);
      paramIndex++;
    }
    
    if (endDate) {
      dateConditions.push(`DATE(s.sale_date) <= $${paramIndex}`);
      params.push(endDate);
      paramIndex++;
    }
    
    // Role-based filtering: ADMIN/SUPERADMIN see all; others see only their own
    if (!canSeeAllSales && userId) {
      dateConditions.push(`s.created_by = $${paramIndex}`);
      params.push(userId);
      paramIndex++;
    }
    
    const dateFilter = dateConditions.length > 0 ? `AND ${dateConditions.join(' AND ')}` : '';
    
    // Today's sales
    let todayParams: any[] = [];
    let todayFilter = '';
    if (canSeeAllSales) {
      todayFilter = `DATE(s.sale_date) = CURRENT_DATE`;
    } else {
      todayFilter = `DATE(s.sale_date) = CURRENT_DATE AND s.created_by = $1`;
      todayParams = [userId];
    }
    
    const todaySalesQuery = `
      SELECT 
        COALESCE(SUM(s.total_amount), 0) as sales_today,
        COUNT(s.id) as transactions_today
      FROM pos_sales s
      WHERE ${todayFilter}
    `;
    const todayResult = await pool.query(todaySalesQuery, todayParams);
    
    // This month's sales
    let monthParams: any[] = [];
    let monthFilter = '';
    if (canSeeAllSales) {
      monthFilter = `DATE_TRUNC('month', s.sale_date) = DATE_TRUNC('month', CURRENT_DATE)`;
    } else {
      monthFilter = `DATE_TRUNC('month', s.sale_date) = DATE_TRUNC('month', CURRENT_DATE) AND s.created_by = $1`;
      monthParams = [userId];
    }
    
    const monthSalesQuery = `
      SELECT 
        COALESCE(SUM(s.total_amount), 0) as sales_this_month,
        COUNT(s.id) as transactions_this_month
      FROM pos_sales s
      WHERE ${monthFilter}
    `;
    const monthResult = await pool.query(monthSalesQuery, monthParams);
    
    // Overall stats (with date filter if provided)
    let overallParams: any[] = [];
    let overallConditions: string[] = [];
    
    if (!canSeeAllSales && userId) {
      overallConditions.push(`s.created_by = $1`);
      overallParams.push(userId);
    }
    
    if (startDate) {
      const paramIndex = overallParams.length + 1;
      overallConditions.push(`DATE(s.sale_date) >= $${paramIndex}`);
      overallParams.push(startDate);
    }
    
    if (endDate) {
      const paramIndex = overallParams.length + 1;
      overallConditions.push(`DATE(s.sale_date) <= $${paramIndex}`);
      overallParams.push(endDate);
    }
    
    const overallWhereClause = overallConditions.length > 0 ? `WHERE ${overallConditions.join(' AND ')}` : '';
    
    const overallQuery = `
      SELECT 
        COALESCE(SUM(s.total_amount), 0) as total_sales,
        COUNT(s.id) as total_transactions,
        COALESCE(AVG(s.total_amount), 0) as average_sale,
        COALESCE(MIN(s.total_amount), 0) as min_sale,
        COALESCE(MAX(s.total_amount), 0) as max_sale
      FROM pos_sales s
      ${overallWhereClause}
    `;
    const itemsSoldQuery = `
      SELECT COALESCE(SUM(si.quantity), 0)::int as items_sold
      FROM pos_sales_items si
      JOIN pos_sales s ON si.sale_id = s.id
      ${overallWhereClause}
    `;
    const [overallResult, itemsSoldResult] = await Promise.all([
      pool.query(overallQuery, overallParams),
      pool.query(itemsSoldQuery, overallParams),
    ]);
    
    // Top selling products (use same filter logic)
    const topProductsQuery = `
      SELECT 
        p.brand_name as product_name,
        SUM(si.quantity) as total_quantity,
        SUM(si.subtotal) as total_revenue,
        COUNT(DISTINCT si.sale_id) as times_sold
      FROM pos_sales_items si
      JOIN pos_sales s ON si.sale_id = s.id
      LEFT JOIN inventory_products p ON si.product_id = p.id
      ${overallWhereClause}
      GROUP BY p.brand_name
      ORDER BY total_revenue DESC
      LIMIT 5
    `;
    const topProductsResult = await pool.query(topProductsQuery, overallParams);
    
    // Sales by cashier (only for ADMIN/SUPERADMIN)
    let cashierStats: any[] = [];
    if (canSeeAllSales) {
      let cashierConditions: string[] = [];
      let cashierParams: any[] = [];
      let cashierParamIndex = 1;
      
      if (startDate) {
        cashierConditions.push(`DATE(s.sale_date) >= $${cashierParamIndex}`);
        cashierParams.push(startDate);
        cashierParamIndex++;
      }
      
      if (endDate) {
        cashierConditions.push(`DATE(s.sale_date) <= $${cashierParamIndex}`);
        cashierParams.push(endDate);
        cashierParamIndex++;
      }
      
      const cashierWhereClause = cashierConditions.length > 0 ? `WHERE ${cashierConditions.join(' AND ')}` : '';
      
      const cashierQuery = `
        SELECT 
          s.created_by as cashier_id,
          COALESCE(st.first_name || ' ' || st.last_name, u.email) as cashier_name,
          u.email as cashier_email,
          COUNT(s.id) as transaction_count,
          COALESCE(SUM(s.total_amount), 0) as total_sales
        FROM pos_sales s
        JOIN users u ON s.created_by = u.id
        LEFT JOIN staff st ON u.id = st.user_id
        ${cashierWhereClause}
        GROUP BY s.created_by, st.first_name, st.last_name, u.email
        ORDER BY total_sales DESC
        LIMIT 10
      `;
      const cashierResult = await pool.query(cashierQuery, cashierParams);
      cashierStats = cashierResult.rows;
    }
    
    res.json({
      today: {
        sales: parseFloat(todayResult.rows[0]?.sales_today || 0),
        transactions: parseInt(todayResult.rows[0]?.transactions_today || 0),
      },
      thisMonth: {
        sales: parseFloat(monthResult.rows[0]?.sales_this_month || 0),
        transactions: parseInt(monthResult.rows[0]?.transactions_this_month || 0),
      },
      overall: {
        totalSales: parseFloat(overallResult.rows[0]?.total_sales || 0),
        totalTransactions: parseInt(overallResult.rows[0]?.total_transactions || 0),
        averageSale: parseFloat(overallResult.rows[0]?.average_sale || 0),
        minSale: parseFloat(overallResult.rows[0]?.min_sale || 0),
        maxSale: parseFloat(overallResult.rows[0]?.max_sale || 0),
        itemsSold: parseInt(itemsSoldResult.rows[0]?.items_sold || 0),
      },
      topProducts: topProductsResult.rows.map(row => ({
        productName: row.product_name || 'Unknown Product',
        totalQuantity: parseInt(row.total_quantity || 0),
        totalRevenue: parseFloat(row.total_revenue || 0),
        timesSold: parseInt(row.times_sold || 0),
      })),
      cashierStats: cashierStats.map(row => ({
        cashierId: row.cashier_id,
        cashierName: row.cashier_name,
        cashierEmail: row.cashier_email,
        transactionCount: parseInt(row.transaction_count || 0),
        totalSales: parseFloat(row.total_sales || 0),
      })),
    });
  } catch (error: any) {
    console.error('Error fetching sales stats:', error);
    res.status(500).json({ message: 'Failed to fetch sales statistics', error: error.message });
  }
};

// Get list of all cashiers (for ADMIN/SUPERADMIN filter dropdown)
export const getCashiers = async (req: Request, res: Response) => {
  try {
    const userRole = (req as any).user?.role;
    const canSeeAllSales = userRole === 'ADMIN' || userRole === 'SUPERADMIN' || userRole === 'POS_ADMIN' || userRole === 'INVENTORY_ADMIN';
    
    // Temporary removal of role check for debugging
    /*
    if (!canSeeAllSales) {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }
    */
    
    const cashiersQuery = `
      SELECT DISTINCT
        u.id,
        COALESCE(
          NULLIF(TRIM(CONCAT_WS(' ', st.first_name, st.last_name)), ''),
          NULLIF(TRIM(CONCAT_WS(' ', u.first_name, u.last_name)), ''),
          u.email,
          'User ' || SUBSTRING(u.id::text, 1, 8)
        ) as name,
        u.email,
        u.role
      FROM users u
      LEFT JOIN staff st ON u.id = st.user_id
      ORDER BY name, u.email
    `;
    
    const result = await pool.query(cashiersQuery);
    
    res.json(result.rows.map(row => ({
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
    })));
  } catch (error: any) {
    console.error('Error fetching cashiers:', error);
    res.status(500).json({ message: 'Failed to fetch cashiers', error: error.message });
  }
};

