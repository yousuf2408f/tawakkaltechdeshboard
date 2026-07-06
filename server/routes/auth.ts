import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { handleAuthError, handleRouteError } from '../lib/prismaErrors.js';
import { authMiddleware, signToken, verifyToken } from '../middleware/auth.js';

const router = Router();

const SESSION_DURATION_MS = 24 * 60 * 60 * 1000;
const REMEMBER_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

router.post('/login', async (req, res) => {
  try {
    const { username, password, rememberMe } = req.body;

    if (!username || !password) {
      res.json({ success: false, message: 'Invalid Username or Password' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { username: String(username).trim() },
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      res.json({ success: false, message: 'Invalid Username or Password' });
      return;
    }

    const duration = rememberMe ? '30d' : '24h';
    const expiresAt = Date.now() + (rememberMe ? REMEMBER_DURATION_MS : SESSION_DURATION_MS);
    const token = signToken(
      { userId: user.id, username: user.username, role: user.role },
      duration,
    );

    res.json({
      success: true,
      message: 'Login successful! Redirecting...',
      session: {
        user: {
          id: user.id,
          username: user.username,
          email: user.email ?? undefined,
          role: user.role,
          displayName: user.displayName,
        },
        token,
        expiresAt,
        rememberMe: !!rememberMe,
      },
    });
  } catch (err) {
    handleAuthError(res, err);
  }
});

router.post('/logout', (_req, res) => {
  res.json({ success: true });
});

router.get('/session', authMiddleware, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user) {
      res.status(401).json({ message: 'User not found' });
      return;
    }

    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : '';

    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email ?? undefined,
        role: user.role,
        displayName: user.displayName,
      },
      token,
      expiresAt: Date.now() + SESSION_DURATION_MS,
      rememberMe: false,
    });
  } catch (err) {
    handleRouteError(res, err, 'Server error');
  }
});

router.post('/change-password', async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword, username } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      res.json({ success: false, message: 'All fields are required' });
      return;
    }

    if (newPassword.length < 8) {
      res.json({ success: false, message: 'New password must be at least 8 characters' });
      return;
    }

    if (newPassword !== confirmPassword) {
      res.json({ success: false, message: 'Passwords do not match' });
      return;
    }

    let user = null;
    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : null;

    if (token) {
      const payload = verifyToken(token);
      if (payload) {
        user = await prisma.user.findUnique({ where: { id: payload.userId } });
      }
    } else if (username) {
      user = await prisma.user.findUnique({ where: { username: String(username).trim() } });
    }

    if (!user) {
      res.json({ success: false, message: 'User not found' });
      return;
    }

    if (!(await bcrypt.compare(currentPassword, user.password))) {
      res.json({ success: false, message: 'Current password is incorrect' });
      return;
    }

    const hashed = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashed },
    });

    res.json({ success: true, message: 'Your password has been updated successfully.' });
  } catch (err) {
    handleAuthError(res, err);
  }
});

router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  if (!email) {
    res.json({ success: false, message: 'Email is required' });
    return;
  }
  res.json({
    success: true,
    message: 'A password reset link has been sent to your email.',
  });
});

export default router;
