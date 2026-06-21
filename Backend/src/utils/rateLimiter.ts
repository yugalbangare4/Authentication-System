import NodeCache from 'node-cache';

// Using a single cache instance for rate limiting
// We don't set a default TTL here, we set it per key
export const rateLimitCache = new NodeCache();

/**
 * Atomically increments a counter in the cache and returns the new value.
 * @param key The cache key
 * @param ttlSeconds The TTL in seconds (only applied if the key is newly created)
 */
const increment = (key: string, ttlSeconds: number): number => {
  const current = rateLimitCache.get<number>(key) || 0;
  const newValue = current + 1;
  // If it's a new key, we set the TTL. Otherwise we keep the existing TTL (node-cache does this if we don't pass TTL to set, but actually node-cache overwrites TTL if we don't pass it, wait.)
  // node-cache `.set` replaces the key and TTL.
  // We want to keep the TTL of the first request.
  const ttl = rateLimitCache.getTtl(key);
  if (ttl) {
    // ttl is a timestamp in ms
    const remainingTtlSeconds = Math.max(1, Math.floor((ttl - Date.now()) / 1000));
    rateLimitCache.set(key, newValue, remainingTtlSeconds);
  } else {
    rateLimitCache.set(key, newValue, ttlSeconds);
  }
  return newValue;
};

// --- Login Limits ---

export const recordFailedLoginIp = (ip: string) => increment(`login_fail_ip:${ip}`, 60); // 1 minute
export const getFailedLoginIpCount = (ip: string) => rateLimitCache.get<number>(`login_fail_ip:${ip}`) || 0;

export const recordFailedLoginEmail = (email: string) => increment(`login_fail_email:${email}`, 3600); // 1 hour
export const getFailedLoginEmailCount = (email: string) => rateLimitCache.get<number>(`login_fail_email:${email}`) || 0;

export const clearLoginFailures = (ip: string, email: string) => {
  rateLimitCache.del(`login_fail_ip:${ip}`);
  rateLimitCache.del(`login_fail_email:${email}`);
};

// --- OTP Limits ---

export const setOtpCooldown = (email: string) => {
  rateLimitCache.set(`otp_cooldown:${email}`, true, 60); // 60 seconds
};
export const isOtpOnCooldown = (email: string) => {
  return rateLimitCache.has(`otp_cooldown:${email}`);
};

export const recordOtpDailyRequest = (email: string) => increment(`otp_daily:${email}`, 86400); // 24 hours
export const getOtpDailyRequestCount = (email: string) => rateLimitCache.get<number>(`otp_daily:${email}`) || 0;

// OTP verification attempts
export const recordOtpAttempt = (otpId: string) => increment(`otp_attempts:${otpId}`, 900); // 15 mins (max TTL of an OTP)
export const getOtpAttemptCount = (otpId: string) => rateLimitCache.get<number>(`otp_attempts:${otpId}`) || 0;
export const clearOtpAttempts = (otpId: string) => rateLimitCache.del(`otp_attempts:${otpId}`);
