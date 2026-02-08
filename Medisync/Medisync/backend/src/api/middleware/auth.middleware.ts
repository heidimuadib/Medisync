// Authentication middleware for protecting routes
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../../config/index.js';
import { pool } from '../../config/database.js';

// Extend the Express Request interface to include the user property
declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

export const protect = async (req: Request, res: Response, next: NextFunction) => {
  // If user is already authenticated (e.g. by previous middleware), skip
  if (req.user) {
    return next();
  }

  const bearer = req.headers.authorization;

  if (!bearer || !bearer.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized: No token provided' });
  }

  const token = bearer.split(' ')[1];
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as any;
    const userId = decoded?.id;
    
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized: Invalid token payload' });
    }

    // Verify user exists in database and is active
    const userResult = await pool.query(
      `SELECT id, email, role, is_active FROM users WHERE id = $1`,
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({ 
        message: 'Unauthorized: User does not exist. Please log out and log in again.' 
      });
    }

    const user = userResult.rows[0];
    if (!user.is_active) {
      return res.status(401).json({ 
        message: 'Unauthorized: Account is deactivated. Please contact administrator.' 
      });
    }

    // Attach verified user data to request
    req.user = {
      id: user.id,
      email: user.email,
      role: user.role
    };
    
    next();
  } catch (e: any) {
    if (e.name === 'JsonWebTokenError' || e.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Unauthorized: Invalid or expired token' });
    }
    return res.status(401).json({ message: 'Unauthorized: Token verification failed' });
  }
};

export const authorize = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: You do not have permission to perform this action' });
    }
    next();
  };
};
