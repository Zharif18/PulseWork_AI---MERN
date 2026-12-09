import React, { useCallback, useEffect, useState } from 'react';
import AppLayout from '../layouts/AppLayout';
import { adminApi } from '../services/api';

export default function AdminPage() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadUsers = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.getUsers(page, 10);
      setUsers(data.users || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers(1);
  }, [loadUsers]);

  const handleRoleChange = async (userId, role) => {
    try {
      await adminApi.updateUserRole(userId, role);
      await loadUsers(pagination.page);
    } catch (err) {
      setError(err.message || 'Failed to update role');
    }
  };

  return (
    <AppLayout>
      <div className="dashboard-header">
        <h1 className="page-title">Admin — Registered Users</h1>
        <span style={{ fontSize: 13, color: '#64748b' }}>Total: {pagination.total}</span>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="panel-card">
        {loading ? (
          <div style={{ color: '#64748b' }}>Loading users...</div>
        ) : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Workspace</th>
                  <th>Role</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>{u.name || '—'}</td>
                    <td>{u.email}</td>
                    <td>{u.workspaceName || '—'}</td>
                    <td>
                      <select
                        className="form-select"
                        style={{ width: 'auto', padding: '4px 8px', fontSize: 13 }}
                        value={u.role}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                      >
                        <option value="member">member</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {pagination.totalPages > 1 && (
              <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={pagination.page <= 1}
                  onClick={() => loadUsers(pagination.page - 1)}
                >
                  Previous
                </button>
                <span style={{ alignSelf: 'center', fontSize: 13, color: '#64748b' }}>
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => loadUsers(pagination.page + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
