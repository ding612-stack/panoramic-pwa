import React, { useState, useEffect, useRef } from 'react';
import { KeyRound, Mail, AlertCircle, X, ShieldAlert } from 'lucide-react';

interface LoginModalProps {
  onSuccess: () => void;
  onCancel: () => void;
}

// Pre-computed SHA-256 hashes of credentials
const USERNAME_HASH = '58e0a926e0b62a4c06997713922572564bce638720bdaf4b86a33d8cf9cb4c55'; // ding612@gmail.com
const PASSWORD_HASH = '373741f72e79f323a236b86aee149b22b8624ba31835610b067c1be0cf8728bc'; // WCHeights@1865

async function computeSHA256(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message.trim());
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export default function LoginModal({ onSuccess, onCancel }: LoginModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  // Auto focus on username field on mount
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const userHash = await computeSHA256(username.toLowerCase());
      const passHash = await computeSHA256(password);

      if (userHash === USERNAME_HASH && passHash === PASSWORD_HASH) {
        // Correct credentials
        sessionStorage.setItem('pano_admin_authenticated', 'true');
        onSuccess();
      } else {
        // Failed credentials
        setError('Invalid username or password. Access denied.');
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred during authentication. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      backgroundColor: 'rgba(5, 5, 8, 0.85)',
      backdropFilter: 'blur(10px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2000, // Higher than other overlays
      padding: '20px',
    }} className="animate-fade-in">
      <div 
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '420px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
          border: '1px solid var(--border-glass-focus)',
          position: 'relative'
        }}
      >
        {/* Decorative Glow */}
        <div style={{
          position: 'absolute',
          top: '-50px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '200px',
          height: '100px',
          background: 'radial-gradient(circle, rgba(6,182,212,0.15) 0%, transparent 70%)',
          pointerEvents: 'none',
          zIndex: 0
        }} />

        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '24px 24px 16px',
          borderBottom: '1px solid var(--border-glass)',
          zIndex: 1
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              background: 'rgba(168, 85, 247, 0.1)',
              color: 'var(--accent-purple)',
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <ShieldAlert size={18} />
            </div>
            <h2 style={{ fontSize: '1.2rem', fontFamily: 'var(--font-title)', fontWeight: '600' }}>Admin Auth Required</h2>
          </div>
          <button onClick={onCancel} className="btn-icon" style={{ borderRadius: '50%', width: '32px', height: '32px' }}>
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          zIndex: 1
        }}>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', lineHeight: '1.5' }}>
            Please authenticate to access the admin controls. Only authorized creators can import or delete panoramas.
          </p>

          {/* Error Message */}
          {error && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              borderRadius: '8px',
              padding: '12px',
              display: 'flex',
              gap: '10px',
              alignItems: 'flex-start',
              color: 'var(--accent-red)',
              fontSize: '0.85rem'
            }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{error}</span>
            </div>
          )}

          {/* Username */}
          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <Mail size={14} style={{ color: 'var(--accent-cyan)' }} />
              <span>Username / Email</span>
            </label>
            <input 
              ref={inputRef}
              type="email"
              placeholder="name@example.com"
              className="form-control"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              disabled={loading}
              autoComplete="username"
            />
          </div>

          {/* Password */}
          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <KeyRound size={14} style={{ color: 'var(--accent-cyan)' }} />
              <span>Password</span>
            </label>
            <input 
              type="password"
              placeholder="••••••••"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
              autoComplete="current-password"
            />
          </div>

          {/* Buttons */}
          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '12px',
            marginTop: '12px',
            borderTop: '1px solid var(--border-glass)',
            paddingTop: '20px'
          }}>
            <button 
              type="button" 
              className="btn-secondary" 
              onClick={onCancel}
              disabled={loading}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn-primary"
              disabled={loading}
              style={{ padding: '10px 24px' }}
            >
              {loading ? 'Authenticating...' : 'Unlock'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
