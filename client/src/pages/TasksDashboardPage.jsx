import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../layouts/AppLayout';
import { taskApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PriorityBadge, StatusBadge, formatDueDate } from '../components/Badges';
import CreateTaskModal from '../components/CreateTaskModal';

const STATUS_TABS = ['All', 'To do', 'Doing', 'Done'];

export default function TasksDashboardPage() {
  const navigate = useNavigate();
  const { searchQuery } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [activities, setActivities] = useState([]);
  const [activeStatus, setActiveStatus] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      setError('');
      const data = await taskApi.list();
      setTasks(data.tasks || []);
      setActivities(data.activities || []);
    } catch (err) {
      setError(err.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchesStatus = activeStatus === 'All' || t.status === activeStatus;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q));
      return matchesStatus && matchesSearch;
    });
  }, [tasks, activeStatus, searchQuery]);

  const handleCreateTask = async (payload) => {
    await taskApi.create(payload);
    await loadTasks();
  };

  return (
    <AppLayout>
      <div className="dashboard-layout">
        <section>
          <div className="dashboard-header">
            <h1 className="page-title">Tasks</h1>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              + New Task
            </button>
          </div>

          <div className="filter-tabs" role="tablist" aria-label="Task status filter">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeStatus === tab}
                className={`filter-tab ${activeStatus === tab ? 'active' : ''}`}
                onClick={() => setActiveStatus(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          {error && <div className="error-banner">{error}</div>}

          {loading ? (
            <div style={{ color: '#64748b', padding: '24px 0' }}>Loading tasks...</div>
          ) : filteredTasks.length === 0 ? (
            <div className="panel-card" style={{ textAlign: 'center', color: '#64748b' }}>
              No tasks match the current filter. Click <strong>+ New Task</strong> to create one.
            </div>
          ) : (
            <div className="task-grid">
              {filteredTasks.map((task) => (
                <article
                  key={task._id}
                  className="task-card"
                  onClick={() => navigate(`/tasks/${task._id}`)}
                >
                  <div className="task-card-title" title={task.title}>
                    {task.title}
                  </div>
                  <div className="task-card-badges">
                    <StatusBadge status={task.status} />
                    <PriorityBadge priority={task.priority} />
                  </div>
                  <div className="task-card-due">{formatDueDate(task.dueDate)}</div>
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="panel-card" aria-label="Activity feed">
          <h2 className="panel-title">Activity feed</h2>
          {activities.length === 0 ? (
            <p style={{ fontSize: 13, color: '#64748b' }}>No recent workspace activity.</p>
          ) : (
            <div className="activity-list">
              {activities.map((item) => (
                <div key={item._id} className="activity-item">
                  <div className="activity-msg">{item.message}</div>
                  <div className="activity-time">
                    {new Date(item.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      {showCreateModal && (
        <CreateTaskModal
          onClose={() => setShowCreateModal(false)}
          onSave={handleCreateTask}
        />
      )}
    </AppLayout>
  );
}
