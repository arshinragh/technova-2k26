'use client';
import { useEffect } from 'react';

export default function EventsRedirect() {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.location.replace('/#events');
    }
  }, []);

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      fontFamily: "'DM Sans', Arial, sans-serif"
    }}>
      <p style={{ color: '#677080' }}>Loading event line-up…</p>
    </div>
  );
}
