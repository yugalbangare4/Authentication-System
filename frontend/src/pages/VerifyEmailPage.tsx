import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader, RefreshCw, CheckCircle2 } from 'lucide-react';

const VerifyEmailPage = () => {
  const [searchParams] = useSearchParams();
  const emailParam = searchParams.get('email');
  const navigate = useNavigate();
  
  const [email, setEmail] = useState(emailParam || '');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [resendMessage, setResendMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(60); // 60 seconds cooldown initially
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    // Focus the first input on mount
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  // Timer for resend cooldown
  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const handleChange = (index: number, value: string) => {
    // Only allow numbers
    if (!/^[0-9]*$/.test(value)) return;

    const newOtp = [...otp];
    // Take only the last character if they pasted multiple or typed quickly
    newOtp[index] = value.substring(value.length - 1);
    setOtp(newOtp);

    // Auto-advance to next input
    if (value && index < 5 && inputRefs.current[index + 1]) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    // Handle backspace to go to previous input
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
    if (!pastedData) return;

    const newOtp = [...otp];
    for (let i = 0; i < pastedData.length; i++) {
      newOtp[i] = pastedData[i];
    }
    setOtp(newOtp);
    
    // Focus the next empty input or the last one
    const nextIndex = Math.min(pastedData.length, 5);
    inputRefs.current[nextIndex]?.focus();
  };

  const handleResend = async () => {
    if (!email) {
      setError('Please provide an email address first.');
      return;
    }

    if (cooldown > 0) return;

    setError('');
    setResendMessage('');
    setIsResending(true);

    try {
      const response = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to resend verification code');
      }

      setResendMessage(data.message || 'Verification code resent successfully!');
      setCooldown(60); // Reset cooldown
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResendMessage('');
    
    const otpString = otp.join('');
    if (otpString.length !== 6) {
      setError('Please enter all 6 digits of your code.');
      return;
    }
    
    if (!email) {
      setError('Email is missing.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`/api/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: otpString })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to verify email');
      }

      navigate('/login/email?verified=true');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="auth-container glass-container" style={{ textAlign: 'center' }}>
        <h1>Verify Email</h1>
        <p style={{ marginBottom: '2rem' }}>
          Enter the 6-digit verification code sent to <strong>{email}</strong>
        </p>

        {error && (
          <div className="alert alert-error" style={{ textAlign: 'left', marginBottom: '1rem' }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {resendMessage && (
          <div className="alert alert-success" style={{ textAlign: 'left', marginBottom: '1rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '0.75rem', borderRadius: '0.5rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <CheckCircle2 size={18} />
            <span>{resendMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {!emailParam && (
            <div className="form-group" style={{ textAlign: 'left', marginBottom: '1.5rem' }}>
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                className="form-input"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          )}

          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            gap: '0.5rem', 
            marginBottom: '2rem' 
          }}>
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(el) => { inputRefs.current[index] = el; }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                className="form-input"
                style={{ 
                  width: '3.5rem', 
                  height: '4rem', 
                  fontSize: '1.5rem', 
                  textAlign: 'center',
                  padding: '0'
                }}
              />
            ))}
          </div>

          <button type="submit" className="btn-primary" disabled={isLoading || otp.join('').length !== 6} style={{ marginBottom: '1.5rem' }}>
            {isLoading ? <Loader className="spinner" size={18} /> : 'Verify Account'}
            {!isLoading && <ArrowRight size={18} />}
          </button>
          
          <div style={{ fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.7)' }}>
            Didn't receive the code?{' '}
            {cooldown > 0 ? (
              <span style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                Resend in {cooldown}s
              </span>
            ) : (
              <button 
                type="button" 
                onClick={handleResend}
                disabled={isResending}
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  color: 'var(--primary-color)', 
                  cursor: 'pointer',
                  fontWeight: '600',
                  padding: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem'
                }}
              >
                {isResending ? <Loader className="spinner" size={14} /> : <RefreshCw size={14} />}
                {isResending ? 'Sending...' : 'Resend Code'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default VerifyEmailPage;
