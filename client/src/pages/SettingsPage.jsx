import React from 'react';
import AppLayout from '../layouts/AppLayout';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { user } = useAuth();

  return (
    <AppLayout>
      <h1 className="page-title" style={{ marginBottom: 20 }}>
        Settings
      </h1>
      <div className="panel-card" style={{ maxWidth: 520 }}>
        <h2 className="panel-title">Workspace Profile</h2>
        <div style={{ display: 'grid', gap: 12, fontSize: 14 }}>
          <div>
            <strong>Name:</strong> {user?.name || '—'}
          </div>
          <div>
            <strong>Email:</strong> {user?.email}
          </div>
          <div>
            <strong>Workspace:</strong> {user?.workspaceName || 'PulseWorks Workspace'}
          </div>
          <div>
            <strong>Role:</strong> {user?.role}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
