import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import AppLayout from '../layouts/AppLayout';
import { taskApi } from '../services/api';
import { PriorityBadge, StatusBadge, formatBytes, formatDueDate } from '../components/Badges';

const ALLOWED_TYPES = ['image/png', 'image/jpeg'];
const MAX_BYTES = 5 * 1024 * 1024;

export default function TaskDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploadAlert, setUploadAlert] = useState('');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [summary, setSummary] = useState('');
  const [summarizing, setSummarizing] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editTitleError, setEditTitleError] = useState('');

  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState([]);
  const [asking, setAsking] = useState(false);

  const loadTask = useCallback(async () => {
    try {
      setError('');
      const data = await taskApi.getById(id);
      setTask(data.task);
      setSummary(data.task.aiSummary || '');
    } catch (err) {
      setError(err.message || 'Failed to load task');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  const handleFieldUpdate = async (updates) => {
    try {
      const data = await taskApi.update(id, updates);
      setTask(data.task);
    } catch (err) {
      setError(err.message || 'Failed to update task');
    }
  };

  const handleStartEdit = () => {
    setEditTitle(task.title);
    setEditDescription(task.description || '');
    setEditTitleError('');
    setEditing(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const trimmed = editTitle.trim();
    if (trimmed.length < 3 || trimmed.length > 120) {
      setEditTitleError('Title must be 3-120 characters');
      return;
    }
    setEditTitleError('');
    await handleFieldUpdate({ title: trimmed, description: editDescription });
    setEditing(false);
  };

  const handleDeleteTask = async () => {
    try {
      await taskApi.remove(id);
      navigate('/tasks', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to delete task');
    }
  };

  const handleFileUpload = async (file) => {
    if (!file) return;
    setUploadAlert('');

    if (!ALLOWED_TYPES.includes(file.type)) {
      setUploadAlert('Unsupported file type. Only PNG and JPG images are allowed.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setUploadAlert('File exceeds the 5 MB maximum size limit.');
      return;
    }

    setUploading(true);
    try {
      const data = await taskApi.uploadAttachment(id, file);
      setTask(data.task);
    } catch (err) {
      setUploadAlert(err.message || 'File upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveAttachment = async (attachmentId) => {
    setUploadAlert('');
    try {
      const data = await taskApi.deleteAttachment(id, attachmentId);
      setTask(data.task);
    } catch (err) {
      setUploadAlert(err.message || 'Failed to remove attachment');
    }
  };

  const handleSummarize = async () => {
    setSummarizing(true);
    try {
      const data = await taskApi.summarize(id);
      setSummary(data.summary);
      setTask(data.task);
    } catch (err) {
      setError(err.message || 'Failed to generate summary');
    } finally {
      setSummarizing(false);
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    setAsking(true);
    try {
      const data = await taskApi.ask(id, question.trim());
      setAnswer(data.answer);
      setSources(data.sources || []);
    } catch (err) {
      setError(err.message || 'Failed to query documents');
    } finally {
      setAsking(false);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div style={{ color: '#64748b' }}>Loading task details...</div>
      </AppLayout>
    );
  }

  if (!task) {
    return (
      <AppLayout>
        <div className="error-banner">{error || 'Task not found'}</div>
        <Link to="/tasks" className="btn btn-secondary">
          <ArrowLeft size={15} /> Back to Tasks
        </Link>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div style={{ marginBottom: 16 }}>
        <Link to="/tasks" className="btn btn-secondary" style={{ fontSize: 13, padding: '6px 12px' }}>
          <ArrowLeft size={14} /> Back to Tasks
        </Link>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="detail-layout">
        {/* Primary Column (Left) */}
        <div className="panel-card">
          <div className="detail-header">
            <div>
              <h1 className="page-title">{task.title}</h1>
              <div className="detail-badges">
                <StatusBadge status={task.status} />
                <PriorityBadge priority={task.priority} />
                <span className="task-card-due">{formatDueDate(task.dueDate)}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                aria-label="Update status"
                className="form-select"
                style={{ width: 'auto', padding: '6px 10px', fontSize: 13 }}
                value={task.status}
                onChange={(e) => handleFieldUpdate({ status: e.target.value })}
              >
                <option value="To do">To do</option>
                <option value="Doing">Doing</option>
                <option value="Done">Done</option>
              </select>

              <select
                aria-label="Update priority"
                className="form-select"
                style={{ width: 'auto', padding: '6px 10px', fontSize: 13 }}
                value={task.priority}
                onChange={(e) => handleFieldUpdate({ priority: e.target.value })}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>

              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '6px 10px' }}
                onClick={handleStartEdit}
                title="Edit title and description"
              >
                <Pencil size={15} />
              </button>

              <button
                type="button"
                className="btn btn-danger"
                style={{ padding: '6px 10px' }}
                onClick={handleDeleteTask}
                title="Delete task"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>

          {editing ? (
            <form onSubmit={handleSaveEdit} style={{ marginBottom: 20 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-task-title">
                  Title
                </label>
                <input
                  id="edit-task-title"
                  type="text"
                  className="form-input"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
                {editTitleError && <div className="inline-error">{editTitleError}</div>}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-task-desc">
                  Description
                </label>
                <textarea
                  id="edit-task-desc"
                  className="form-textarea"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn btn-primary">
                  Save changes
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="detail-description">
              {task.description || 'No description provided.'}
            </div>
          )}

          <h2 className="panel-title">Attachments</h2>

          {uploadAlert && (
            <div className="error-banner" role="alert">
              {uploadAlert}
            </div>
          )}

          {task.attachments && task.attachments.length > 0 && (
            <div className="attachment-list">
              {task.attachments.map((att) => (
                <div key={att._id} className="attachment-row">
                  <a
                    href={att.url}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: '#2563eb', fontWeight: 500 }}
                  >
                    {att.originalName} {formatBytes(att.size)}
                  </a>
                  <button
                    type="button"
                    className="attachment-remove"
                    aria-label={`Remove ${att.originalName}`}
                    onClick={() => handleRemoveAttachment(att._id)}
                  >
                    x
                  </button>
                </div>
              ))}
            </div>
          )}

          <div
            className={`dropzone ${dragging ? 'dragging' : ''}`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const droppedFile = e.dataTransfer.files?.[0];
              handleFileUpload(droppedFile);
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,.png,.jpg,.jpeg"
              style={{ display: 'none' }}
              onChange={(e) => {
                handleFileUpload(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            {uploading ? 'Uploading...' : 'Drop PNG / JPG here (max 5 MB)'}
          </div>
        </div>

        {/* Context Column (Right) */}
        <div className="context-stack">
          <div className="panel-card">
            <h2 className="panel-title">AI summary</h2>
            <div className="ai-preview">
              {summary || 'Click "Summarise" to generate an AI overview of this task and its context.'}
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSummarize}
              disabled={summarizing}
            >
              {summarizing ? 'Summarising...' : 'Summarise'}
            </button>
          </div>

          <div className="panel-card">
            <h2 className="panel-title">Ask your documents</h2>
            <form onSubmit={handleAsk} className="ask-row">
              <input
                type="text"
                className="form-input"
                placeholder="Question"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" disabled={asking}>
                {asking ? '...' : 'Ask'}
              </button>
            </form>

            {answer && (
              <div className="ai-preview" style={{ marginBottom: 0 }}>
                {answer}
              </div>
            )}

            <div className="sources-footer">
              Sources:{' '}
              {sources.length > 0
                ? sources.join(', ')
                : task.attachments?.map((a) => a.originalName).join(', ') || 'None'}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
