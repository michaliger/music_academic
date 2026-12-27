import React from 'react';
import { Link } from 'react-router-dom';

export const authInputClass = 'auth-input';

const MESSAGE_COLORS = { success: '#166534', error: '#b91c1c', info: '#755303' };

// המסגרת המשותפת של הדפים התחברות והרשמה
export default function AuthLayout({ title, status, submitLabel, onSubmit, busy, footer, children }) {
  return (
    <div className="auth-page">
      <header className="auth-bar"><Link to="/">מאגר קבצים</Link></header>
      <div className="auth-card">
        <h2>{title}</h2>
        <div className="auth-body">
          <form onSubmit={onSubmit}>
            {children}
            <button type="submit" disabled={busy} className="site-btn">{submitLabel}</button>
          </form>
          {status?.text && (
            <p role="status" style={{ marginTop: 14, fontWeight: 700, color: MESSAGE_COLORS[status.type] || MESSAGE_COLORS.info }}>{status.text}</p>
          )}
          <p style={{ marginTop: 16 }}>{footer}</p>
        </div>
      </div>
    </div>
  );
}
