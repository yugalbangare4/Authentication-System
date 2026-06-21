import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '../db/db';
import { generateOtpToken, generateJwt } from '../utils/tokens';
import { sendVerificationEmail, sendPasswordResetEmail, sendAccountNotFoundEmail } from '../utils/mailer';
import { AuthRequest } from '../middleware/auth.middleware';
import { 
  recordFailedLoginIp, getFailedLoginIpCount, 
  recordFailedLoginEmail, getFailedLoginEmailCount, clearLoginFailures,
  setOtpCooldown, isOtpOnCooldown, recordOtpDailyRequest, getOtpDailyRequestCount,
  recordOtpAttempt, getOtpAttemptCount, clearOtpAttempts
} from '../utils/rateLimiter';

// Schemas for validation
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  email: z.string().email(),
  otp: z.string(),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
});

export const register = async (req: Request, res: Response) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input', details: parsed.error.format() });
      return;
    }

    const { email, password, name } = parsed.data;

    if (isOtpOnCooldown(email)) {
      res.status(429).json({ error: 'Please wait before requesting another verification code.' });
      return;
    }

    if (getOtpDailyRequestCount(email) >= 5) {
      res.status(429).json({ error: 'Daily limit reached for verification codes.' });
      return;
    }

    // Check if user exists
    const existingUser = await db.user.findUnique({ where: { email } });
    if (existingUser) {
      res.status(400).json({ error: 'User already exists' });
      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await db.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
      },
    });

    // Generate token
    const verificationToken = generateOtpToken();

    // Save token to db
    await db.token.create({
      data: {
        userId: user.id,
        token: verificationToken,
        type: 'VERIFICATION',
        // expires in 24 hours
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), 
      },
    });

    setOtpCooldown(email);
    recordOtpDailyRequest(email);

    // Send email
    await sendVerificationEmail(user.email, verificationToken);

    res.status(201).json({ 
      message: 'Registration successful. Please check your email to verify your account.' 
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const verifyEmail = async (req: Request, res: Response) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp || typeof otp !== 'string') {
      res.status(400).json({ error: 'Invalid or missing email/otp' });
      return;
    }

    // Find user by email
    const user = await db.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({ error: 'Invalid OTP or email' });
      return;
    }

    // Find latest token in db by userId
    const dbToken = await db.token.findFirst({
      where: { 
        userId: user.id,
        type: 'VERIFICATION'
      },
      orderBy: { createdAt: 'desc' }
    });

    if (!dbToken) {
      res.status(401).json({ error: 'No pending verification found' });
      return;
    }

    const attemptCount = getOtpAttemptCount(dbToken.id);
    if (attemptCount >= 5) {
      await db.token.delete({ where: { id: dbToken.id } });
      clearOtpAttempts(dbToken.id);
      res.status(401).json({ error: 'Too many failed attempts. Code invalidated. Please request a new one.' });
      return;
    }

    if (dbToken.token !== otp) {
      recordOtpAttempt(dbToken.id);
      res.status(401).json({ error: 'Invalid OTP' });
      return;
    }

    // Check if expired
    if (dbToken.expiresAt < new Date()) {
      res.status(401).json({ error: 'Token expired' });
      return;
    }

    // Verify user
    await db.user.update({
      where: { id: dbToken.userId },
      data: { emailVerified: new Date() },
    });

    // Delete token and clear attempts
    await db.token.delete({ where: { id: dbToken.id } });
    clearOtpAttempts(dbToken.id);

    res.status(200).json({ message: 'Email verified successfully. You can now login.' });
  } catch (error) {
    console.error('Verification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const resendVerification = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== 'string') {
      res.status(400).json({ error: 'Email is required' });
      return;
    }

    if (isOtpOnCooldown(email)) {
      res.status(429).json({ error: 'Please wait before requesting another verification code.' });
      return;
    }

    if (getOtpDailyRequestCount(email) >= 5) {
      res.status(429).json({ error: 'Daily limit reached for verification codes.' });
      return;
    }

    const user = await db.user.findUnique({ where: { email } });
    if (!user) {
      // Return success even if user doesn't exist to prevent enumeration
      setOtpCooldown(email);
      recordOtpDailyRequest(email);
      res.status(200).json({ message: 'If your account exists, a new verification code has been sent.' });
      return;
    }

    if (user.emailVerified) {
      res.status(400).json({ error: 'Account is already verified.' });
      return;
    }

    // Generate new token
    const verificationToken = generateOtpToken();

    // Invalidate old VERIFICATION tokens
    await db.token.deleteMany({
      where: {
        userId: user.id,
        type: 'VERIFICATION'
      }
    });

    // Save token to db
    await db.token.create({
      data: {
        userId: user.id,
        token: verificationToken,
        type: 'VERIFICATION',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), 
      },
    });

    setOtpCooldown(email);
    recordOtpDailyRequest(email);

    // Send email
    await sendVerificationEmail(user.email, verificationToken);

    res.status(200).json({ message: 'Verification code resent successfully.' });
  } catch (error) {
    console.error('Resend verification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input', details: parsed.error.format() });
      return;
    }

    const { email, password } = parsed.data;
    const ip = req.ip || req.socket.remoteAddress || 'unknown';

    if (getFailedLoginIpCount(ip) >= 20) {
      res.status(429).json({ error: 'Too many requests. Please try again later.' }); // Generic error
      return;
    }

    if (getFailedLoginEmailCount(email) >= 5) {
      // Tarpit
      await new Promise(resolve => setTimeout(resolve, 2000));
    }

    // Find user
    const user = await db.user.findUnique({ where: { email } });
    
    let isValidUser = true;
    if (!user || !user.password || !user.emailVerified) {
      isValidUser = false;
    } else {
      const passwordMatch = await bcrypt.compare(password, user.password);
      if (!passwordMatch) {
        isValidUser = false;
      }
    }

    if (!isValidUser) {
      recordFailedLoginIp(ip);
      recordFailedLoginEmail(email);
      res.status(401).json({ error: 'Invalid credentials' }); // Generic error
      return;
    }

    // Clear failures on success
    clearLoginFailures(ip, email);

    // Generate JWT
    const token = generateJwt(user!.id);

    res.status(200).json({ 
      message: 'Login successful',
      token,
      user: {
        id: user!.id,
        email: user!.email,
        name: user!.name
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input', details: parsed.error.format() });
      return;
    }

    const { email } = parsed.data;

    if (isOtpOnCooldown(email)) {
      res.status(429).json({ error: 'Please wait before requesting another verification code.' });
      return;
    }

    if (getOtpDailyRequestCount(email) >= 5) {
      res.status(429).json({ error: 'Daily limit reached for verification codes.' });
      return;
    }

    const user = await db.user.findUnique({ where: { email } });
    
    // Always consume cooldown and daily cap regardless of user existence to prevent enumeration
    setOtpCooldown(email);
    recordOtpDailyRequest(email);

    if (!user) {
      // Send a different email to prevent enumeration but inform the owner
      await sendAccountNotFoundEmail(email);
      res.status(200).json({ message: 'If an account with that email exists, we sent a password reset link.' });
      return;
    }

    const resetToken = generateOtpToken();

    // Delete existing reset tokens for this user
    await db.token.deleteMany({
      where: {
        userId: user.id,
        type: 'RESET_PASSWORD'
      }
    });

    await db.token.create({
      data: {
        userId: user.id,
        token: resetToken,
        type: 'RESET_PASSWORD',
        expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes as per strict TTL
      },
    });

    await sendPasswordResetEmail(user.email, resetToken);

    res.status(200).json({ message: 'If an account with that email exists, we sent a password reset link.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input', details: parsed.error.format() });
      return;
    }

    const { email, otp, newPassword } = parsed.data;

    const user = await db.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({ error: 'Invalid OTP or email' });
      return;
    }

    const dbToken = await db.token.findFirst({
      where: {
        userId: user.id,
        type: 'RESET_PASSWORD'
      },
      orderBy: { createdAt: 'desc' }
    });

    if (!dbToken) {
      res.status(401).json({ error: 'No pending reset found' });
      return;
    }

    const attemptCount = getOtpAttemptCount(dbToken.id);
    if (attemptCount >= 5) {
      await db.token.delete({ where: { id: dbToken.id } });
      clearOtpAttempts(dbToken.id);
      res.status(401).json({ error: 'Too many failed attempts. Code invalidated. Please request a new one.' });
      return;
    }

    if (dbToken.token !== otp) {
      recordOtpAttempt(dbToken.id);
      res.status(401).json({ error: 'Invalid OTP' });
      return;
    }

    if (dbToken.expiresAt < new Date()) {
      res.status(401).json({ error: 'OTP expired' });
      return;
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await db.user.update({
      where: { id: user.id },
      data: { password: hashedPassword }
    });

    await db.token.delete({ where: { id: dbToken.id } });
    clearOtpAttempts(dbToken.id);

    res.status(200).json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteAccount = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    await db.user.delete({ where: { id: userId } });

    res.status(200).json({ message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
