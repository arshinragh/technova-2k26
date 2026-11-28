'use client';
import { useEffect } from 'react';

export default function RegisterRedirect() {
  useEffect(() => {
    // Navigate smoothly to the registration view on the main site
    if (typeof window !== 'undefined') {
      window.location.replace('/#register');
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
      <p style={{ color: '#677080' }}>Loading registration form…</p>
    </div>
  );
}

