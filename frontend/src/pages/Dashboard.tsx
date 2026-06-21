import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, User, AlertTriangle } from 'lucide-react';

const Dashboard = () => {
  const { user, logout, token } = useAuth();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleDeleteAccount = async () => {
    if (!window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
      return;
    }

    setIsDeleting(true);
    setError('');

    try {
      const response = await fetch('/api/auth/account', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete account');
      }

      // Automatically logs the user out and clears local storage
      logout();
    } catch (err: any) {
      setError(err.message);
      setIsDeleting(false);
    }
  };

  return (
    <div style={{ flex: 1, padding: '2rem' }}>
      <div className="navbar" style={{ borderRadius: '16px', marginBottom: '2rem' }}>
        <div className="logo">
          <User color="var(--accent-color)" />
          <span>AuthSystem</span>
        </div>
        <button 
          onClick={logout}
          className="btn-secondary" 
          style={{ width: 'auto', padding: '0.5rem 1rem' }}
        >
          <LogOut size={16} />
          Logout
        </button>
      </div>

      <div className="glass-container" style={{ maxWidth: '800px', margin: '0 auto' }}>
        <h1>Welcome, {user?.name || 'User'}!</h1>
        <p style={{ marginBottom: '2rem' }}>You have successfully authenticated into the system.</p>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
            <AlertTriangle size={18} />
            <span>{error}</span>
          </div>
        )}

        <div style={{ 
          background: 'rgba(0,0,0,0.2)', 
          padding: '1.5rem', 
          borderRadius: '12px',
          border: '1px solid var(--glass-border)',
          marginBottom: '2rem'
        }}>
          <h3 style={{ marginBottom: '1rem', color: 'var(--text-primary)' }}>Your Profile Details</h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '1rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Email:</span>
            <span style={{ fontWeight: 500 }}>{user?.email}</span>
            
            <span style={{ color: 'var(--text-secondary)' }}>ID:</span>
            <span style={{ fontFamily: 'monospace', color: 'var(--accent-color)' }}>{user?.id}</span>
            
            <span style={{ color: 'var(--text-secondary)' }}>Status:</span>
            <span style={{ color: 'var(--success-color)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--success-color)' }} />
              Verified
            </span>
          </div>
        </div>

        <div style={{ 
          background: 'rgba(239, 68, 68, 0.1)', 
          padding: '1.5rem', 
          borderRadius: '12px',
          border: '1px solid rgba(239, 68, 68, 0.3)'
        }}>
          <h3 style={{ marginBottom: '1rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={20} />
            Danger Zone
          </h3>
          <p style={{ marginBottom: '1rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            Once you delete your account, there is no going back. Please be certain.
          </p>
          <button 
            onClick={handleDeleteAccount}
            disabled={isDeleting}
            style={{
              background: '#ef4444',
              color: 'white',
              border: 'none',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              fontWeight: 500,
              cursor: isDeleting ? 'not-allowed' : 'pointer',
              opacity: isDeleting ? 0.7 : 1,
              transition: 'opacity 0.2s'
            }}
          >
            {isDeleting ? 'Deleting...' : 'Delete Account'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
