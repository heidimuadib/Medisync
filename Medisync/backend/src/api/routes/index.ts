import { Router } from 'express';
import authRoutes from './auth.routes';
import queueRoutes from './queue.routes';
import dashboardRoutes from './dashboard.routes';

const router = Router();

router.get('/health', (req, res) => {
  res.json({ ok: true, service: 'medisync-backend', time: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/queue', queueRoutes);
router.use('/dashboard', dashboardRoutes);
// Other routes will be added here

export default router;
