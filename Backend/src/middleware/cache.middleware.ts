import { Request, Response, NextFunction } from 'express';
import NodeCache from 'node-cache';

// Standard cache for 5 minutes
const cache = new NodeCache({ stdTTL: 300, checkperiod: 320 });

/**
 * Middleware to cache GET requests.
 * @param duration Duration in seconds for which the response should be cached.
 */
export const cacheMiddleware = (duration?: number) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET') {
      console.warn('Cannot cache non-GET methods');
      return next();
    }

    const key = req.originalUrl;
    const cachedResponse = cache.get(key);

    if (cachedResponse) {
      console.log(`Cache hit for key: ${key}`);
      res.send(cachedResponse);
    } else {
      console.log(`Cache miss for key: ${key}`);
      
      // Override the res.send function to intercept the response
      const originalSend = res.send;
      
      res.send = (body: any): Response => {
        // Only cache if the status code is 2xx
        if (res.statusCode >= 200 && res.statusCode < 300) {
          cache.set(key, body, duration || 300); // use provided duration or default to 5 min
        }
        return originalSend.call(res, body);
      };
      
      next();
    }
  };
};
