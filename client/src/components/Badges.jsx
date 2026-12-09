import React from 'react';

const STATUS_CLASS = {
  'To do': 'badge-status-todo',
  Doing: 'badge-status-doing',
  Done: 'badge-status-done',
};

const PRIORITY_CLASS = {
  Low: 'badge-priority-low',
  Medium: 'badge-priority-medium',
  High: 'badge-priority-high',
  Urgent: 'badge-priority-urgent',
};

export function StatusBadge({ status }) {
  return <span className={`badge ${STATUS_CLASS[status] || 'badge-status-todo'}`}>{status}</span>;
}

export function PriorityBadge({ priority }) {
  return (
    <span className={`badge ${PRIORITY_CLASS[priority] || 'badge-priority-medium'}`}>
      {priority}
    </span>
  );
}

export function formatDueDate(dateValue) {
  if (!dateValue) return 'No due date';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return 'No due date';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  return `Due ${day}-${month}`;
}

export function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
