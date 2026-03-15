import { Request, Response } from 'express';
import { pool } from '../../src/config/database.js';

export const getPOSDashboardStats = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;
    const { month, year } = req.query;
    
    // Build date filter
    let dateFilter = '';
    let queryParams: any[] = [];
    let paramIndex = 1;
    
    // Role-based filtering
    if (userRole !== 'ADMIN' && userId) {
      dateFilter = `WHERE s.created_by = $${paramIndex}`;
      queryParams.push(userId);
      paramIndex++;
    } else {
      dateFilter = 'WHERE 1=1';
    }
    
    if (month !== undefined && month !== '' && year !== undefined && year !== '') {
      // Frontend sends month as 0-11 (JavaScript getMonth()); use as-is for Date constructor
      const monthNum = parseInt(month as string, 10);
      const yearNum = parseInt(year as string, 10);
      const startDate = new Date(yearNum, monthNum, 1);
      const endDate = new Date(yearNum, monthNum + 1, 0);
      console.log('[POS Dashboard] Date filter:', { 
        month, 
        year, 
        startDate: startDate.toISOString().split('T')[0], 
        endDate: endDate.toISOString().split('T')[0] 
      });
      dateFilter += ` AND DATE(s.sale_date) BETWEEN $${paramIndex} AND $${paramIndex + 1}`;
      queryParams.push(startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]);
      paramIndex += 2;
    } else {
      // Default to current month
      const now = new Date();
      const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      console.log('[POS Dashboard] Default date filter:', { 
        startDate: startDate.toISOString().split('T')[0], 
        endDate: endDate.toISOString().split('T')[0] 
      });
      dateFilter += ` AND DATE(s.sale_date) BETWEEN $${paramIndex} AND $${paramIndex + 1}`;
      queryParams.push(startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]);
      paramIndex += 2;
    }

    // Today's sales
    let todayParams: any[] = [];
    let todayFilter = '';
    if (userRole === 'ADMIN') {
      todayFilter = `WHERE DATE(s.sale_date) = CURRENT_DATE`;
    } else {
      todayFilter = `WHERE DATE(s.sale_date) = CURRENT_DATE AND s.created_by = $1`;
      todayParams = [userId];
    }
    
    const todaySalesQuery = `
      SELECT COALESCE(SUM(total_amount), 0) as sales_today
      FROM pos_sales s
      ${todayFilter}
    `;
    
    // This month's sales
    const monthSalesQuery = `
      SELECT COALESCE(SUM(total_amount), 0) as sales_this_month
      FROM pos_sales s
      ${dateFilter}
    `;
    
    console.log('[POS Dashboard] Month sales query:', monthSalesQuery);
    console.log('[POS Dashboard] Query params:', queryParams);
    
    // Total transactions
    const totalTransactionsQuery = `
      SELECT COUNT(DISTINCT s.id) as total_transactions
      FROM pos_sales s
      ${dateFilter}
    `;
    
    // Total customers - using distinct cashiers (since we don't have patient_id in new schema)
    const totalCustomersQuery = `
      SELECT COUNT(DISTINCT s.created_by) as total_customers
      FROM pos_sales s
      ${dateFilter}
    `;
    
    // Average sale value
    const avgSaleValueQuery = `
      SELECT COALESCE(AVG(total_amount), 0) as avg_sale_value
      FROM pos_sales s
      ${dateFilter}
    `;

    // Top product - use the same date filter logic
    const topProductQuery = `
      SELECT 
        p.brand_name as product_name,
        SUM(si.quantity) as total_sold
      FROM pos_sales_items si
      JOIN pos_sales s ON si.sale_id = s.id
      JOIN inventory_products p ON si.product_id = p.id
      ${dateFilter}
      GROUP BY p.brand_name
      ORDER BY total_sold DESC
      LIMIT 1
    `;

    const [todaySales, monthSales, totalTransactions, totalCustomers, avgSaleValue, topProduct] = await Promise.all([
      pool.query(todaySalesQuery, todayParams),
      pool.query(monthSalesQuery, queryParams),
      pool.query(totalTransactionsQuery, queryParams),
      pool.query(totalCustomersQuery, queryParams),
      pool.query(avgSaleValueQuery, queryParams),
      pool.query(topProductQuery, queryParams)
    ]);

    console.log('[POS Dashboard] Query results:', {
      todaySales: todaySales.rows[0],
      monthSales: monthSales.rows[0],
      totalTransactions: totalTransactions.rows[0],
      totalCustomers: totalCustomers.rows[0],
      avgSaleValue: avgSaleValue.rows[0],
      topProduct: topProduct.rows[0]
    });

    res.json({
      salesToday: parseFloat(todaySales.rows[0]?.sales_today || 0),
      thisMonthSales: parseFloat(monthSales.rows[0]?.sales_this_month || 0),
      totalTransactions: parseInt(totalTransactions.rows[0]?.total_transactions || 0),
      totalCustomers: parseInt(totalCustomers.rows[0]?.total_customers || 0),
      avgSaleValue: parseFloat(avgSaleValue.rows[0]?.avg_sale_value || 0),
      topProduct: topProduct.rows[0] ? {
        name: topProduct.rows[0].product_name || 'No product',
        sales: parseInt(topProduct.rows[0].total_sold || 0)
      } : { name: 'No sales', sales: 0 }
    });
  } catch (error: any) {
    console.error('Error fetching POS dashboard stats:', error);
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

export const getPOSSalesTrends = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;
    const { month, year } = req.query;
    
    // Build date filter
    let dateFilter = '';
    let queryParams: any[] = [];
    let paramIndex = 1;
    
    // Role-based filtering
    if (userRole !== 'ADMIN' && userId) {
      dateFilter = `WHERE s.created_by = $${paramIndex}`;
      queryParams.push(userId);
      paramIndex++;
    } else {
      dateFilter = 'WHERE 1=1';
    }
    
    if (month !== undefined && month !== '' && year !== undefined && year !== '') {
      const monthNum = parseInt(month as string, 10);
      const yearNum = parseInt(year as string, 10);
      const startDate = new Date(yearNum, monthNum, 1);
      const endDate = new Date(yearNum, monthNum + 1, 0);
      dateFilter += ` AND DATE(s.sale_date) BETWEEN $${paramIndex} AND $${paramIndex + 1}`;
      queryParams.push(startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]);
      paramIndex += 2;
    } else {
      // Default to last 7 days
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - 7);
      dateFilter += ` AND DATE(s.sale_date) BETWEEN $${paramIndex} AND $${paramIndex + 1}`;
      queryParams.push(startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]);
      paramIndex += 2;
    }

    const trendsQuery = `
      SELECT 
        DATE(s.sale_date) as date,
        SUM(s.total_amount) as sales
      FROM pos_sales s
      ${dateFilter}
      GROUP BY DATE(s.sale_date)
      ORDER BY DATE(s.sale_date) ASC
    `;

    const result = await pool.query(trendsQuery, queryParams);
    
    const trends = result.rows.map(row => ({
      date: new Date(row.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      sales: parseFloat(row.sales || 0)
    }));

    res.json(trends);
  } catch (error: any) {
    console.error('Error fetching POS sales trends:', error);
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

export const getPOSRecentTransactions = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;
    const limit = parseInt(req.query.limit as string) || 10;
    
    // Role-based filtering
    let whereClause = '';
    let params: any[] = [];
    
    if (userRole !== 'ADMIN' && userId) {
      whereClause = 'WHERE s.created_by = $1';
      params = [userId, limit];
    } else {
      whereClause = 'WHERE 1=1';
      params = [limit];
    }
    
    const transactionsQuery = `
      SELECT 
        s.id,
        TO_CHAR(s.sale_date, 'HH12:MI AM') as time,
        TO_CHAR(s.sale_date, 'MM/DD/YYYY') as sale_date,
        s.total_amount,
        s.payment_type,
        (
          SELECT STRING_AGG(p.brand_name, ', ' ORDER BY p.brand_name)
          FROM pos_sales_items si
          JOIN inventory_products p ON si.product_id = p.id
          WHERE si.sale_id = s.id
          LIMIT 3
        ) as products
      FROM pos_sales s
      ${whereClause}
      ORDER BY s.sale_date DESC, s.created_at DESC
      LIMIT $${params.length}
    `;

    const result = await pool.query(transactionsQuery, params);
    
    const transactions = result.rows.map((row) => ({
      id: row.id,
      time: row.time,
      date: row.sale_date,
      products: row.products || 'No products',
      amount: parseFloat(row.total_amount || 0),
      paymentType: row.payment_type || 'cash',
    }));

    res.json(transactions);
  } catch (error: any) {
    console.error('Error fetching POS recent transactions:', error);
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};
