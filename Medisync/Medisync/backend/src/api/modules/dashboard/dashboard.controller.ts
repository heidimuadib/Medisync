import { Request, Response } from 'express';
import * as dashboardService from '../dashboard/dashboard.service.js';

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const stats = await dashboardService.getDashboardStats();
    res.status(200).json(stats);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch dashboard stats', error: error.message });
  }
};


