import React from 'react';

export default function ErrorAlert({ error, onRetry, onClose }) {
  if (!error) return null;

  const getErrorTitle = (code) => {
    switch (code) {
      case 'API_KEY_MISSING':
        return 'API Key Required';
      case 'INVALID_API_KEY':
        return 'Invalid API Key';
      case 'TIMEOUT':
        return 'Request Timeout';
      case 'RATE_LIMIT_EXCEEDED':
        return 'Rate Limit Exceeded';
      case 'NETWORK_ERROR':
        return 'Network Error';
      case 'MALFORMED_JSON':
        return 'AI Output Formatting Error';
      default:
        return 'Error Occurred';
    }
  };

  const getErrorMessage = (errorObj) => {
    if (typeof errorObj === 'string') return errorObj;
    return errorObj.message || 'An unexpected error occurred. Please try again.';
  };

  const errorCode = typeof error === 'object' ? error.error : null;
  const errorTitle = getErrorTitle(errorCode);
  const errorMessage = getErrorMessage(error);

  return (
    <div className="error-alert-box glass-card">
      <div className="error-title">
        <span className="error-icon">⚠️</span>
        <h3>{errorTitle}</h3>
      </div>
      <p className="error-desc">{errorMessage}</p>
      
      <div className="error-actions">
        {onRetry && (
          <button className="btn btn-primary" onClick={onRetry}>
            🔄 Try Again
          </button>
        )}
        {onClose && (
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        )}
      </div>
    </div>
  );
}
