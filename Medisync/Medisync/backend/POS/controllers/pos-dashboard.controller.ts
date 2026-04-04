import { Request, Response } from 'express';
import { pool } from '../../src/config/database.js';

export const getPOSDashboardStats = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;
    const canSeeAllSales = userRole === 'ADMIN' || userRole === 'SUPERADMIN';
    const { month, year } = req.query;
    
    // Build date filter
    let dateFilter = '';
    let queryParams: any[] = [];
    let paramIndex = 1;
    
    // Role-based filtering: ADMIN and SUPERADMIN see all sales; others see only their own
    if (!canSeeAllSales && userId) {
      dateFilter = `WHERE s.created_by = $${paramIndex}`;
      queryParams.push(userId);
      paramIndex++;
    } else {
      dateFilter = 'WHERE 1=1';
    }
    
    if (month !== undefined && month !== '' && year !== undefined && year !== '') {
      // Frontend sends month as 0-11 (JavaScript getMonth()). Build YYYY-MM-DD without timezone shift.
      const monthNum = parseInt(month as string, 10);
      const yearNum = parseInt(year as string, 10);
      const startStr = `${yearNum}-${String(monthNum + 1).padStart(2, '0')}-01`;
      const lastDay = new Date(yearNum, monthNum + 1, 0).getDate();
      const endStr = `${yearNum}-${String(monthNum + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      console.log('[POS Dashboard] Date filter:', { month, year, startStr, endStr });
      dateFilter += ` AND DATE(s.sale_date) BETWEEN $${paramIndex} AND $${paramIndex + 1}`;
      queryParams.push(startStr, endStr);
      paramIndex += 2;
    } else {
      // Default to current month (timezone-safe YYYY-MM-DD)
      const now = new Date();
      const y = now.getFullYear(), m = now.getMonth();
      const startStr = `${y}-${String(m + 1).padStart(2, '0')}-01`;
      const lastDay = new Date(y, m + 1, 0).getDate();
      const endStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      console.log('[POS Dashboard] Default date filter:', { startStr, endStr });
      dateFilter += ` AND DATE(s.sale_date) BETWEEN $${paramIndex} AND $${paramIndex + 1}`;
      queryParams.push(startStr, endStr);
      paramIndex += 2;
    }

    // Today's sales
    let todayParams: any[] = [];
    let todayFilter = '';
    if (canSeeAllSales) {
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
    const transactionsTodayQuery = `
      SELECT COUNT(s.id)::int as transactions_today
      FROM pos_sales s
      ${todayFilter}
    `;
    const itemsSoldTodayQuery = `
      SELECT COALESCE(SUM(si.quantity), 0)::int as items_sold_today
      FROM pos_sales_items si
      JOIN pos_sales s ON si.sale_id = s.id
      ${todayFilter.replace('s.sale_date', 's.sale_date')}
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

    // Items sold this month (same date filter)
    const itemsSoldQuery = `
      SELECT COALESCE(SUM(si.quantity), 0)::int as items_sold
      FROM pos_sales_items si
      JOIN pos_sales s ON si.sale_id = s.id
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

    const [todaySales, transactionsTodayRes, itemsSoldTodayRes, monthSales, totalTransactions, totalCustomers, avgSaleValue, itemsSoldRes, topProduct] = await Promise.all([
      pool.query(todaySalesQuery, todayParams),
      pool.query(transactionsTodayQuery, todayParams),
      pool.query(itemsSoldTodayQuery, todayParams),
      pool.query(monthSalesQuery, queryParams),
      pool.query(totalTransactionsQuery, queryParams),
      pool.query(totalCustomersQuery, queryParams),
      pool.query(avgSaleValueQuery, queryParams),
      pool.query(itemsSoldQuery, queryParams),
      pool.query(topProductQuery, queryParams)
    ]);

    const transactionsToday = parseInt(transactionsTodayRes.rows[0]?.transactions_today || 0);
    const itemsSoldToday = parseInt(itemsSoldTodayRes.rows[0]?.items_sold_today || 0);
    const itemsSold = parseInt(itemsSoldRes.rows[0]?.items_sold || 0);
    const DAILY_TARGET = Number(process.env.POS_DAILY_SALES_TARGET) || 500;

    res.json({
      salesToday: parseFloat(todaySales.rows[0]?.sales_today || 0),
      transactionsToday,
      itemsSoldToday,
      thisMonthSales: parseFloat(monthSales.rows[0]?.sales_this_month || 0),
      totalTransactions: parseInt(totalTransactions.rows[0]?.total_transactions || 0),
      totalCustomers: parseInt(totalCustomers.rows[0]?.total_customers || 0),
      avgSaleValue: parseFloat(avgSaleValue.rows[0]?.avg_sale_value || 0),
      itemsSold,
      dailyTarget: DAILY_TARGET,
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
    const canSeeAllSales = userRole === 'ADMIN' || userRole === 'SUPERADMIN';
    const { month, year, startDate, endDate, cashierId } = req.query;
    
    // Build dynamic conditions
    const conditions: string[] = [];
    const queryParams: any[] = [];
    let paramIndex = 1;

    // 1. Authorization & Cashier Filter
    if (!canSeeAllSales) {
      // Force individual view for regular staff
      conditions.push(`s.created_by = $${paramIndex++}`);
      queryParams.push(userId);
    } else if (cashierId) {
      // Allow superadmin to filter trends by specific staff
      conditions.push(`s.created_by = $${paramIndex++}`);
      queryParams.push(cashierId);
    }

    // 2. Date Filtering
    if (startDate && endDate) {
      // Explicit range (from POS Sales page)
      conditions.push(`DATE(s.sale_date) BETWEEN $${paramIndex++} AND $${paramIndex++}`);
      queryParams.push(startDate, endDate);
    } else if (month !== undefined && month !== '' && year !== undefined && year !== '') {
      // Month/Year (from Dashboard)
      const monthNum = parseInt(month as string, 10);
      const yearNum = parseInt(year as string, 10);
      const startStr = `${yearNum}-${String(monthNum + 1).padStart(2, '0')}-01`;
      const lastDay = new Date(yearNum, monthNum + 1, 0).getDate();
      const endStr = `${yearNum}-${String(monthNum + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      conditions.push(`DATE(s.sale_date) BETWEEN $${paramIndex++} AND $${paramIndex++}`);
      queryParams.push(startStr, endStr);
    } else {
      // Default: Last 30 days
      const end = new Date();
      const start = new Date();
      start.setDate(end.getDate() - 30);
      const startStr = start.toISOString().split('T')[0];
      const endStr = end.toISOString().split('T')[0];
      conditions.push(`DATE(s.sale_date) BETWEEN $${paramIndex++} AND $${paramIndex++}`);
      queryParams.push(startStr, endStr);
    }

    const dateFilter = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : 'WHERE 1=1';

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
    const canSeeAllSales = userRole === 'ADMIN' || userRole === 'SUPERADMIN';
    const limit = parseInt(req.query.limit as string) || 10;
    
    // Role-based filtering: ADMIN and SUPERADMIN see all; others see only their own
    let whereClause = '';
    let params: any[] = [];
    
    if (!canSeeAllSales && userId) {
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

/** Sales today by hour (for peak-hours chart). Uses server date. */
export const getSalesByHourToday = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;
    const canSeeAllSales = userRole === 'ADMIN' || userRole === 'SUPERADMIN';

    let whereClause = "WHERE DATE(s.sale_date) = CURRENT_DATE";
    const params: any[] = [];
    if (!canSeeAllSales && userId) {
      whereClause += " AND s.created_by = $1";
      params.push(userId);
    }

    const query = `
      SELECT
        EXTRACT(HOUR FROM s.sale_date)::int as hour,
        COALESCE(SUM(s.total_amount), 0) as sales
      FROM pos_sales s
      ${whereClause}
      GROUP BY EXTRACT(HOUR FROM s.sale_date)
      ORDER BY hour ASC
    `;
    const result = await pool.query(query, params);
    const byHour = Array.from({ length: 24 }, (_, h) => ({ hour: h, sales: 0 }));
    for (const row of result.rows) {
      byHour[row.hour].sales = parseFloat(row.sales || 0);
    }
    res.json(byHour);
  } catch (error: any) {
    console.error('Error fetching sales by hour:', error);
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};
