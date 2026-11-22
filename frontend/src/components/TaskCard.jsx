import { format, isPast, isToday } from 'date-fns';
import { FiEdit2, FiTrash2, FiCalendar, FiTag, FiClock } from 'react-icons/fi';

const PRIORITY_CLASS = {
  HIGH: 'badge-high',
  MEDIUM: 'badge-medium',
  LOW: 'badge-low',
};

const STATUS_CLASS = {
  PENDING: 'status-pending',
  IN_PROGRESS: 'status-in-progress',
  COMPLETED: 'status-completed',
};

const STATUS_LABEL = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
};

export default function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const isOverdue =
    task.dueDate &&
    isPast(new Date(task.dueDate)) &&
    task.status !== 'COMPLETED';

  const isDueToday = task.dueDate && isToday(new Date(task.dueDate));

  return (
    <div className={`card theme-glass-surface hover:shadow-md transition-shadow ${task.status === 'COMPLETED' ? 'opacity-70' : ''}`}>
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <h3 className={`font-semibold text-gray-800 leading-tight ${task.status === 'COMPLETED' ? 'line-through text-gray-400' : ''}`}>
          {task.title}
        </h3>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onEdit(task)}
            className="p-1.5 text-gray-400 hover:text-blue-600 rounded transition-colors"
            title="Edit task"
          >
            <FiEdit2 size={14} />
          </button>
          <button
            onClick={() => onDelete(task.id)}
            className="p-1.5 text-gray-400 hover:text-red-500 rounded transition-colors"
            title="Delete task"
          >
            <FiTrash2 size={14} />
          </button>
        </div>
      </div>

      {/* Description */}
      {task.description && (
        <p className="text-sm text-gray-500 mb-3 line-clamp-2">{task.description}</p>
      )}

      {/* Meta */}
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className={PRIORITY_CLASS[task.priority]}>{task.priority}</span>
        <span className={STATUS_CLASS[task.status]}>{STATUS_LABEL[task.status]}</span>
        {task.category && (
          <span className="flex items-center gap-1 bg-purple-50 text-purple-600 text-xs px-2 py-0.5 rounded-full">
            <FiTag size={10} /> {task.category}
          </span>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
        {task.dueDate ? (
          <span className={`flex items-center gap-1 text-xs ${isOverdue ? 'text-red-500 font-medium' : isDueToday ? 'text-orange-500 font-medium' : 'text-gray-400'}`}>
            <FiCalendar size={11} />
            {isOverdue ? 'Overdue · ' : isDueToday ? 'Due today · ' : ''}
            {format(new Date(task.dueDate), 'MMM d, yyyy')}
          </span>
        ) : (
          <span className="text-xs text-gray-300 flex items-center gap-1"><FiClock size={11}/> No due date</span>
        )}

        {/* Quick status toggle */}
        {task.status !== 'COMPLETED' && (
          <button
            onClick={() => onStatusChange(task.id, task.status === 'PENDING' ? 'IN_PROGRESS' : 'COMPLETED')}
            className="text-xs text-blue-600 hover:underline"
          >
            {task.status === 'PENDING' ? 'Start →' : 'Complete ✓'}
          </button>
        )}
      </div>
    </div>
  );
}
