import React, { useState } from 'react';
import { X } from 'lucide-react';

export default function CreateTaskModal({ onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('To do');
  const [priority, setPriority] = useState('Medium');
  const [dueDate, setDueDate] = useState('');
  const [titleError, setTitleError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  const validateTitle = (value) => {
    const trimmed = value.trim();
    if (trimmed.length < 3 || trimmed.length > 120) {
      setTitleError('Title must be 3-120 characters');
      return false;
    }
    setTitleError('');
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validateTitle(title)) return;

    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        description,
        status,
        priority,
        dueDate: dueDate || null,
      });
      onClose();
    } catch (err) {
      setSubmitError(err.message || 'Failed to create task');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="new-task-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="new-task-title" style={{ fontSize: 18, fontWeight: 700 }}>
            New Task
          </h2>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: '4px 8px' }}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        {submitError && <div className="error-banner">{submitError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="task-title-input">
              Title
            </label>
            <input
              id="task-title-input"
              type="text"
              className="form-input"
              placeholder="e.g., Prepare Q4 report"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError) validateTitle(e.target.value);
              }}
              onBlur={() => validateTitle(title)}
            />
            {titleError && <div className="inline-error">{titleError}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="task-desc-input">
              Description
            </label>
            <textarea
              id="task-desc-input"
              className="form-textarea"
              placeholder="Capture detailed scope..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="metadata-grid">
            <div>
              <label className="form-label" htmlFor="task-status-select">
                Status
              </label>
              <select
                id="task-status-select"
                className="form-select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="To do">To do</option>
                <option value="Doing">Doing</option>
                <option value="Done">Done</option>
              </select>
            </div>

            <div>
              <label className="form-label" htmlFor="task-priority-select">
                Priority
              </label>
              <select
                id="task-priority-select"
                className="form-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label className="form-label" htmlFor="task-due-input">
                Due date (dd-mm-yyyy)
              </label>
              <input
                id="task-due-input"
                type="date"
                className="form-input"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
