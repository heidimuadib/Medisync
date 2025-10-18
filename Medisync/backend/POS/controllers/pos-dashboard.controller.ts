import { Request, Response } from 'express';
import { pool } from '../../src/config/database';

export const getPOSDashboardStats = async (req: Request, res: Response) => {
  try {
    const { month, year } = req.query;
    
    // Build date filter
    let dateFilter = '';
    let queryParams: any[] = [];
    
    if (month && year) {
      const startDate = new Date(parseInt(year as string), parseInt(month as string), 1);
      const endDate = new Date(parseInt(year as string), parseInt(month as string) + 1, 0);
      dateFilter = 'WHERE DATE(created_at) BETWEEN $1 AND $2';
      queryParams = [startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]];
    } else {
      // Default to current month
      const now = new Date();
      const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      dateFilter = 'WHERE DATE(created_at) BETWEEN $1 AND $2';
      queryParams = [startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]];
    }

    // Today's sales
    const todaySalesQuery = `
      SELECT COALESCE(SUM(total_amount), 0) as sales_today
      FROM pos_sales 
      WHERE DATE(created_at) = CURRENT_DATE AND status = 'COMPLETED'
    `;
    
    // This month's sales
    const monthSalesQuery = `
      SELECT COALESCE(SUM(total_amount), 0) as sales_this_month
      FROM pos_sales 
      ${dateFilter} AND status = 'COMPLETED'
    `;
    
    // Total transactions
    const totalTransactionsQuery = `
      SELECT COUNT(DISTINCT transaction_number) as total_transactions
      FROM pos_sales 
      ${dateFilter} AND status = 'COMPLETED'
    `;
    
    // Total customers (unique patients)
    const totalCustomersQuery = `
      SELECT COUNT(DISTINCT patient_id) as total_customers
      FROM pos_sales 
      ${dateFilter} AND status = 'COMPLETED' AND patient_id IS NOT NULL
    `;
    
    // Average sale value
    const avgSaleValueQuery = `
      SELECT COALESCE(AVG(total_amount), 0) as avg_sale_value
      FROM pos_sales 
      ${dateFilter} AND status = 'COMPLETED'
    `;

    // Top product
    const topProductQuery = `
      SELECT 
        COALESCE(p.brand_name, s.service_name) as product_name,
        SUM(s.quantity) as total_sold
      FROM pos_sales s
      LEFT JOIN inventory_products p ON s.product_id = p.id
      ${dateFilter.replace('created_at', 's.created_at')} AND s.status = 'COMPLETED'
      GROUP BY COALESCE(p.brand_name, s.service_name)
      ORDER BY total_sold DESC
      LIMIT 1
    `;

    const [todaySales, monthSales, totalTransactions, totalCustomers, avgSaleValue, topProduct] = await Promise.all([
      pool.query(todaySalesQuery),
      pool.query(monthSalesQuery, queryParams),
      pool.query(totalTransactionsQuery, queryParams),
      pool.query(totalCustomersQuery, queryParams),
      pool.query(avgSaleValueQuery, queryParams),
      pool.query(topProductQuery, queryParams)
    ]);

    res.json({
      salesToday: parseFloat(todaySales.rows[0].sales_today),
      thisMonthSales: parseFloat(monthSales.rows[0].sales_this_month),
      totalTransactions: parseInt(totalTransactions.rows[0].total_transactions),
      totalCustomers: parseInt(totalCustomers.rows[0].total_customers),
      avgSaleValue: parseFloat(avgSaleValue.rows[0].avg_sale_value),
      topProduct: topProduct.rows[0] ? {
        name: topProduct.rows[0].product_name,
        sales: parseInt(topProduct.rows[0].total_sold)
      } : { name: 'No sales', sales: 0 }
    });
  } catch (error) {
    console.error('Error fetching POS dashboard stats:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getPOSSalesTrends = async (req: Request, res: Response) => {
  try {
    const { month, year } = req.query;
    
    let dateFilter = '';
    let queryParams: any[] = [];
    
    if (month && year) {
      const startDate = new Date(parseInt(year as string), parseInt(month as string), 1);
      const endDate = new Date(parseInt(year as string), parseInt(month as string) + 1, 0);
      dateFilter = 'WHERE DATE(created_at) BETWEEN $1 AND $2';
      queryParams = [startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]];
    } else {
      // Default to last 7 days
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - 7);
      dateFilter = 'WHERE DATE(created_at) BETWEEN $1 AND $2';
      queryParams = [startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]];
    }

    const trendsQuery = `
      SELECT 
        DATE(created_at) as date,
        SUM(total_amount) as sales
      FROM pos_sales 
      ${dateFilter} AND status = 'COMPLETED'
      GROUP BY DATE(created_at)
      ORDER BY DATE(created_at) ASC
    `;

    const result = await pool.query(trendsQuery, queryParams);
    
    const trends = result.rows.map(row => ({
      date: new Date(row.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      sales: parseFloat(row.sales)
    }));

    res.json(trends);
  } catch (error) {
    console.error('Error fetching POS sales trends:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getPOSRecentTransactions = async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;
    
    const transactionsQuery = `
      SELECT 
        transaction_number,
        TO_CHAR(created_at, 'HH12:MI AM') as time,
        product_name,
        total_amount,
        status
      FROM pos_sales 
      WHERE status IN ('COMPLETED', 'REFUNDED')
      ORDER BY created_at DESC
      LIMIT $1
    `;

    const result = await pool.query(transactionsQuery, [limit]);
    
    const transactions = result.rows.map((row, index) => ({
      id: row.transaction_number,
      time: row.time,
      product: row.product_name,
      amount: parseFloat(row.total_amount),
      status: row.status
    }));

    res.json(transactions);
  } catch (error) {
    console.error('Error fetching POS recent transactions:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
