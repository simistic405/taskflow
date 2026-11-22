import { useEffect, useState } from 'react';
import { getTasks } from '../services/task.service';
import Sidebar from '../components/Sidebar';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, getDay, addMonths, subMonths } from 'date-fns';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';

export default function Calendar() {
  const [tasks, setTasks] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(null);

  useEffect(() => {
    // Fetch all tasks for calendar view (no limit)
    getTasks({ limit: 200 })
      .then(({ data }) => setTasks(data.data))
      .catch(console.error);
  }, []);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startPad = getDay(monthStart); // 0=Sun

  const getTasksForDay = (day) =>
    tasks.filter((t) => t.dueDate && isSameDay(new Date(t.dueDate), day));

  const selectedDayTasks = selectedDay ? getTasksForDay(selectedDay) : [];

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 p-6 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Calendar</h1>
          <div className="flex items-center gap-3">
            <button onClick={() => setCurrentMonth((m) => subMonths(m, 1))} className="p-2 rounded-lg hover:bg-gray-100">
              <FiChevronLeft />
            </button>
            <span className="font-semibold text-gray-700 w-36 text-center">
              {format(currentMonth, 'MMMM yyyy')}
            </span>
            <button onClick={() => setCurrentMonth((m) => addMonths(m, 1))} className="p-2 rounded-lg hover:bg-gray-100">
              <FiChevronRight />
            </button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="card">
          {/* Day headers */}
          <div className="grid grid-cols-7 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="text-xs font-semibold text-gray-400 text-center py-2">{d}</div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7 gap-1">
            {/* Padding cells */}
            {Array.from({ length: startPad }).map((_, i) => (
              <div key={`pad-${i}`} />
            ))}
            {days.map((day) => {
              const dayTasks = getTasksForDay(day);
              const isSelected = selectedDay && isSameDay(day, selectedDay);
              return (
                <button
                  key={day.toISOString()}
                  onClick={() => setSelectedDay(isSameDay(day, selectedDay) ? null : day)}
                  className={`min-h-16 p-1.5 rounded-lg text-left transition-colors border ${
                    isSelected
                      ? 'bg-blue-50 border-blue-300'
                      : isToday(day)
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'border-transparent hover:bg-gray-50'
                  }`}
                >
                  <span className={`text-xs font-semibold ${isToday(day) ? 'text-white' : 'text-gray-700'}`}>
                    {format(day, 'd')}
                  </span>
                  <div className="mt-1 space-y-0.5">
                    {dayTasks.slice(0, 2).map((t) => (
                      <div
                        key={t.id}
                        className={`text-xs truncate rounded px-1 py-0.5 ${
                          t.priority === 'HIGH'
                            ? 'bg-red-100 text-red-700'
                            : t.priority === 'MEDIUM'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-green-100 text-green-700'
                        }`}
                      >
                        {t.title}
                      </div>
                    ))}
                    {dayTasks.length > 2 && (
                      <div className="text-xs text-gray-400">+{dayTasks.length - 2} more</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Tasks */}
        {selectedDay && (
          <div className="mt-6">
            <h2 className="text-lg font-semibold text-gray-700 mb-3">
              Tasks due on {format(selectedDay, 'MMMM d, yyyy')}
            </h2>
            {selectedDayTasks.length === 0 ? (
              <p className="text-gray-400 text-sm">No tasks due on this day.</p>
            ) : (
              <div className="space-y-2">
                {selectedDayTasks.map((t) => (
                  <div key={t.id} className="card py-3 flex items-center justify-between">
                    <div>
                      <p className={`font-medium text-sm ${t.status === 'COMPLETED' ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                        {t.title}
                      </p>
                      {t.category && <p className="text-xs text-gray-400">{t.category}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        t.priority === 'HIGH' ? 'badge-high' : t.priority === 'MEDIUM' ? 'badge-medium' : 'badge-low'
                      }`}>{t.priority}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        t.status === 'COMPLETED' ? 'status-completed' : t.status === 'IN_PROGRESS' ? 'status-in-progress' : 'status-pending'
                      }`}>{t.status.replace('_', ' ')}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
