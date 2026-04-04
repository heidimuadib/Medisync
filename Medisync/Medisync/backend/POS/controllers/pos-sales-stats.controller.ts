import { Request, Response } from 'express';
import { pool } from '../../src/config/database.js';

// Get sales statistics and insights
export const getSalesStats = async (req: Request, res: Response) => {
  try {
    // Get user role and ID from authenticated request
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;
    const isAdmin = userRole === 'ADMIN' || userRole === 'SUPERADMIN';
    
    // Filters
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;
    const cashierIdFilter = req.query.cashierId as string;
    
    // Base filter logic: if not admin, force own ID. If admin and filter exists, use it.
    let effectiveCashierId: string | undefined = undefined;
    if (!isAdmin) {
      effectiveCashierId = userId;
    } else if (cashierIdFilter) {
      effectiveCashierId = cashierIdFilter;
    }

    // -- DYNAMIC CONDITION BUILDER --
    const getWhereClause = (customConditions: string[] = []) => {
      const conditions = [...customConditions];
      const vals: any[] = [];
      let idx = 1;

      if (startDate) {
        conditions.push(`DATE(s.sale_date) >= $${idx++}`);
        vals.push(startDate);
      }
      if (endDate) {
        conditions.push(`DATE(s.sale_date) <= $${idx++}`);
        vals.push(endDate);
      }
      if (effectiveCashierId) {
        conditions.push(`s.created_by = $${idx++}`);
        vals.push(effectiveCashierId);
      }

      return {
        clause: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
        params: vals
      };
    };

    // -- 1. TODAY'S SUMMARY -- (Internal ignore start/end dates, just today)
    const todayCond = effectiveCashierId ? [`DATE(s.sale_date) = CURRENT_DATE`, `s.created_by = $1`] : [`DATE(s.sale_date) = CURRENT_DATE`];
    const todayParams = effectiveCashierId ? [effectiveCashierId] : [];
    const todayQuery = `SELECT COALESCE(SUM(total_amount), 0) as sales, COUNT(id) as txns FROM pos_sales s WHERE ${todayCond.join(' AND ')}`;
    const todayRes = await pool.query(todayQuery, todayParams);

    // -- 2. MONTH SUMMARY -- 
    const monthCond = effectiveCashierId ? [`DATE_TRUNC('month', s.sale_date) = DATE_TRUNC('month', CURRENT_DATE)`, `s.created_by = $1`] : [`DATE_TRUNC('month', s.sale_date) = DATE_TRUNC('month', CURRENT_DATE)`];
    const monthParams = effectiveCashierId ? [effectiveCashierId] : [];
    const monthQuery = `SELECT COALESCE(SUM(total_amount), 0) as sales, COUNT(id) as txns FROM pos_sales s WHERE ${monthCond.join(' AND ')}`;
    const monthRes = await pool.query(monthQuery, monthParams);

    // -- 3. OVERALL STATS (Affected by ALL filters) --
    const { clause: overallClause, params: overallParams } = getWhereClause();
    const statsQuery = `
      SELECT 
        COALESCE(SUM(s.total_amount), 0) as total_sales,
        COUNT(s.id) as total_txns,
        COALESCE(AVG(s.total_amount), 0) as avg_sale,
        COALESCE(MIN(s.total_amount), 0) as min_sale,
        COALESCE(MAX(s.total_amount), 0) as max_sale
      FROM pos_sales s
      ${overallClause}
    `;
    const itemsQuery = `
      SELECT COALESCE(SUM(si.quantity), 0)::int as sold
      FROM pos_sales_items si
      JOIN pos_sales s ON si.sale_id = s.id
      ${overallClause}
    `;
    const [statsRes, itemsRes] = await Promise.all([
      pool.query(statsQuery, overallParams),
      pool.query(itemsQuery, overallParams)
    ]);

    // -- 4. TOP PRODUCTS --
    const topProdQuery = `
      SELECT 
        p.brand_name as name,
        SUM(si.quantity) as qty,
        SUM(si.subtotal) as revenue,
        COUNT(DISTINCT si.sale_id) as sales_count
      FROM pos_sales_items si
      JOIN pos_sales s ON si.sale_id = s.id
      LEFT JOIN inventory_products p ON si.product_id = p.id
      ${overallClause}
      GROUP BY p.brand_name
      ORDER BY revenue DESC
      LIMIT 5
    `;
    const topProdRes = await pool.query(topProdQuery, overallParams);

    // -- 5. CASHIER PERFORMANCE --
    let cashierPerformance: any[] = [];
    if (isAdmin) {
      // For this table, we ONLY exclude superadmins/doctors and show performance
      // If a specific cashier is filtered, it shows only them.
      const cashWhere = getWhereClause([`u.role NOT IN ('SUPERADMIN', 'DOCTOR')`]);
      const cashQuery = `
        SELECT 
          u.id,
          COALESCE(st.first_name || ' ' || st.last_name, u.email) as name,
          u.email,
          COUNT(s.id) as txns,
          COALESCE(SUM(s.total_amount), 0) as sales
        FROM pos_sales s
        JOIN users u ON s.created_by = u.id
        LEFT JOIN staff st ON u.id = st.user_id
        ${cashWhere.clause}
        GROUP BY u.id, st.first_name, st.last_name, u.email
        ORDER BY sales DESC
        LIMIT 10
      `;
      const cashRes = await pool.query(cashQuery, cashWhere.params);
      cashierPerformance = cashRes.rows;
    }

    res.json({
      today: {
        sales: parseFloat(todayRes.rows[0].sales),
        transactions: parseInt(todayRes.rows[0].txns)
      },
      thisMonth: {
        sales: parseFloat(monthRes.rows[0].sales),
        transactions: parseInt(monthRes.rows[0].txns)
      },
      overall: {
        totalSales: parseFloat(statsRes.rows[0].total_sales),
        totalTransactions: parseInt(statsRes.rows[0].total_txns),
        averageSale: parseFloat(statsRes.rows[0].avg_sale),
        minSale: parseFloat(statsRes.rows[0].min_sale),
        maxSale: parseFloat(statsRes.rows[0].max_sale),
        itemsSold: parseInt(itemsRes.rows[0].sold)
      },
      topProducts: topProdRes.rows.map(r => ({
        productName: r.name || 'Unknown',
        totalQuantity: parseInt(r.qty || 0),
        totalRevenue: parseFloat(r.revenue || 0),
        timesSold: parseInt(r.sales_count || 0)
      })),
      cashierStats: cashierPerformance.map(r => ({
        cashierId: r.id,
        cashierName: r.name,
        cashierEmail: r.email,
        transactionCount: parseInt(r.txns),
        totalSales: parseFloat(r.sales)
      }))
    });

  } catch (error: any) {
    console.error('Error fetching sales stats:', error);
    res.status(500).json({ message: 'Internal Server Error', error: error.message });
  }
};

// Get list of all cashiers (for ADMIN/SUPERADMIN filter dropdown)
export const getCashiers = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user || (user.role !== 'ADMIN' && user.role !== 'SUPERADMIN')) {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }
    
    // Stable query using positional ordering for Render compatibility
    // Exclude SUPERADMIN from the cashier filter as they are the auditing entity
    const cashiersQuery = `
      SELECT 
        u.id,
        COALESCE(st.first_name || ' ' || st.last_name, u.email) as name,
        u.email
      FROM users u
      LEFT JOIN staff st ON u.id = st.user_id
      WHERE u.id IN (SELECT DISTINCT created_by FROM pos_sales)
      AND u.role != 'SUPERADMIN'
      ORDER BY 2 ASC
    `;
    
    const result = await pool.query(cashiersQuery);
    
    return res.json(result.rows.map(row => ({
      id: row.id,
      name: row.name,
      email: row.email
    })));
  } catch (error: any) {
    console.error('Error fetching cashiers:', error);
    return res.status(500).json({ 
      message: 'Failed to fetch cashiers', 
      error: error.message 
    });
  }
};

