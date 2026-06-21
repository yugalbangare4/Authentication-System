import { Router } from 'express';
import { register, verifyEmail, login, forgotPassword, resetPassword, deleteAccount, resendVerification } from '../controllers/auth.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { authLimiter } from '../middleware/rateLimiter.middleware';

const router = Router();

// Apply authLimiter to all auth routes
router.use(authLimiter);

router.post('/register', register);
router.post('/verify-email', verifyEmail);
router.post('/resend-verification', resendVerification);
router.post('/login', login);

router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Protected routes
router.delete('/account', authMiddleware as any, deleteAccount as any);

export default router;
