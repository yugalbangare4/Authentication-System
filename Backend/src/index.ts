import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app: Express = express();
const port = process.env.PORT || 8000;

// Middleware
app.use(cors());
app.use(express.json()); // Parse JSON bodies

// Routes
import { apiLimiter } from './middleware/rateLimiter.middleware';
import authRoutes from './routes/auth.routes';

app.use('/api/', apiLimiter);
app.use('/api/auth', authRoutes);

import { cacheMiddleware } from './middleware/cache.middleware';
import { rateLimitCache } from './utils/rateLimiter';

// Health check endpoint with cache (cached for 60 seconds)
app.get('/api/health', cacheMiddleware(60), (req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', message: 'Backend is running', timestamp: new Date().toISOString() });
});

// Debug endpoint to view cache data (For development purposes only)
app.get('/api/debug/cache', (req: Request, res: Response) => {
  const keys = rateLimitCache.keys();
  const cacheData = rateLimitCache.mget(keys);
  res.status(200).json({ 
    totalKeys: keys.length,
    data: cacheData 
  });
});

// Start the server
app.listen(port, () => {
  console.log(`[server]: Server is running at http://localhost:${port}`);
});
