import React, { useEffect, useState } from 'react';
import AppLayout from '../layouts/AppLayout';
import { taskApi } from '../services/api';

export default function AnalyticsPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    taskApi
      .list()
      .then((data) => setTasks(data.tasks || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const counts = {
    total: tasks.length,
    todo: tasks.filter((t) => t.status === 'To do').length,
    doing: tasks.filter((t) => t.status === 'Doing').length,
    done: tasks.filter((t) => t.status === 'Done').length,
  };

  return (
    <AppLayout>
      <h1 className="page-title" style={{ marginBottom: 20 }}>
        Analytics
      </h1>

      {loading ? (
        <div style={{ color: '#64748b' }}>Loading metrics...</div>
      ) : (
        <div className="task-grid">
          <div className="panel-card">
            <div style={{ fontSize: 13, color: '#64748b' }}>Total Tasks</div>
            <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>{counts.total}</div>
          </div>
          <div className="panel-card">
            <div style={{ fontSize: 13, color: '#64748b' }}>To do</div>
            <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>{counts.todo}</div>
          </div>
          <div className="panel-card">
            <div style={{ fontSize: 13, color: '#64748b' }}>Doing</div>
            <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4, color: '#1d4ed8' }}>
              {counts.doing}
            </div>
          </div>
          <div className="panel-card">
            <div style={{ fontSize: 13, color: '#64748b' }}>Done</div>
            <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4, color: '#15803d' }}>
              {counts.done}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
