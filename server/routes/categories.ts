import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { handleRouteError } from '../lib/prismaErrors.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

router.get('/', async (_req, res) => {
  try {
    const categories = await prisma.category.findMany({ orderBy: { name: 'asc' } });
    res.json(categories);
  } catch (err) {
    handleRouteError(res, err, 'Failed to fetch categories', 500);
  }
});

router.post('/', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      res.status(400).json({ message: 'Category name is required' });
      return;
    }
    const category = await prisma.category.create({ data: { name } });
    res.status(201).json(category);
  } catch (err) {
    handleRouteError(res, err, 'Category already exists', 400);
  }
});

export default router;
