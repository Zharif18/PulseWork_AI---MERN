import React from 'react';
import SystemBanner from '../components/SystemBanner';

export default function PublicLayout({ children }) {
  return (
    <div className="public-shell">
      <SystemBanner />
      <main className="public-main">{children}</main>
    </div>
  );
}
