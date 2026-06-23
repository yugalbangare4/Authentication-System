import { Link } from 'react-router-dom';
import { Shield, ArrowRight, LogIn, UserPlus, Lock, Zap, CheckCircle } from 'lucide-react';

const LandingPage = () => {
  return (
    <div className="landing-wrapper">
      {/* Animated glow orbs */}
      <div className="landing-glow-1" />
      <div className="landing-glow-2" />
      <div className="landing-glow-3" />

      <div className="landing-content">
        {/* Badge */}
        <div className="landing-badge">
          <div className="landing-badge-dot" />
          Auth System Practise
        </div>

        {/* Logo icon */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
          <div style={{
            width: '72px',
            height: '72px',
            borderRadius: '20px',
            background: 'linear-gradient(135deg, rgba(99,102,241,0.3) 0%, rgba(139,92,246,0.3) 100%)',
            border: '1px solid rgba(99,102,241,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 40px rgba(99,102,241,0.2)',
          }}>
            <Shield size={36} color="#6366f1" />
          </div>
        </div>

        {/* Headline */}
        <h1 className="landing-title">
          The Auth Lab
        </h1>

        {/* Subtitle */}
        <p className="landing-subtitle">
          A hands-on playground for exploring authentication methods —
          from email &amp; password to OAuth, passkeys, and beyond.
        </p>

        {/* CTA Buttons */}
        <div className="landing-cta-group">
          <Link to="/login" className="btn-landing-primary" id="landing-login-btn">
            <LogIn size={18} />
            Login
          </Link>
          <Link to="/signup" className="btn-landing-secondary" id="landing-signup-btn">
            <UserPlus size={18} />
            Sign Up
          </Link>
        </div>

        {/* Feature pills */}
        <div className="landing-features">
          <span className="landing-feature">
            <CheckCircle size={14} className="landing-feature-icon" style={{ color: '#6366f1' }} />
            Email &amp; Password
          </span>
          <span className="landing-feature">
            <Zap size={14} className="landing-feature-icon" style={{ color: '#6366f1' }} />
            More methods soon
          </span>
          <span className="landing-feature">
            <Lock size={14} className="landing-feature-icon" style={{ color: '#6366f1' }} />
            Secure by design
          </span>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
