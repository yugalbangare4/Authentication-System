import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { config } from '../config/config';

export const generateOtpToken = () => {
  // Generate a random 6-digit number
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export const generateJwt = (userId: string) => {
  return jwt.sign({ userId }, config.JWT_SECRET, {
    expiresIn: '7d', // 7 days expiration
  });
};

export const verifyJwt = (token: string) => {
  try {
    return jwt.verify(token, config.JWT_SECRET) as { userId: string };
  } catch (error) {
    return null;
  }
};
