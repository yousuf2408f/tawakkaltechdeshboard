import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { handleRouteError } from '../lib/prismaErrors.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const unreadOnly = req.query.unread === 'true';
    const notifications = await prisma.notification.findMany({
      where: unreadOnly ? { read: false } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const unreadCount = await prisma.notification.count({ where: { read: false } });
    res.json({ items: notifications, unreadCount });
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch notifications', 500);
  }
});

router.patch('/:id/read', async (req, res) => {
  try {
    const notification = await prisma.notification.update({
      where: { id: req.params.id },
      data: { read: true },
    });
    res.json(notification);
  } catch (err) {
    handleRouteError(res, err, 'Failed to update notification', 400);
  }
});

router.patch('/read-all', async (_req, res) => {
  try {
    await prisma.notification.updateMany({ data: { read: true } });
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Failed to mark all as read', 400);
  }
});

export default router;
