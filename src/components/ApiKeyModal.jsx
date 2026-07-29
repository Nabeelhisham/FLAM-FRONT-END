import React, { useState } from 'react';

export default function ApiKeyModal({ isOpen, onClose, onSave, currentKey }) {
  const [key, setKey] = useState(currentKey || '');
  const [showKey, setShowKey] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(key.replace(/[^\x20-\x7E]/g, '').trim());
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2 style={{ fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          ⚙️ Settings
        </h2>
        
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          To call the Gemini API, you need an API key. 
          If you have set <code>GEMINI_API_KEY</code> on your backend server's <code>.env</code> file, you can leave this blank.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="api-key-input">
              Gemini API Key
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="api-key-input"
                type={showKey ? 'text' : 'password'}
                className="text-input"
                style={{ paddingRight: '3rem' }}
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="AIzaSy..."
              />
              <button
                type="button"
                style={{
                  position: 'absolute',
                  right: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '1.1rem'
                }}
                onClick={() => setShowKey(!showKey)}
              >
                {showKey ? '👁️' : '🕶️'}
              </button>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Keys are only stored in your browser's local cache and are never saved on our server. Get a key for free from <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer">Google AI Studio</a>.
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Configuration
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
