import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getTaskStats } from '../services/task.service';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import { useAlarm } from '../components/AlarmProvider';
import { FiList, FiClock, FiPlay, FiCheckCircle, FiAlertCircle, FiTrendingUp, FiPlus, FiBell } from 'react-icons/fi';

const StatCard = ({ icon: Icon, label, value, color, bg }) => (
  <div className="card flex items-center gap-4">
    <div className={`p-3 rounded-xl ${bg}`}>
      <Icon className={`text-xl ${color}`} />
    </div>
    <div>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
      <p className="text-sm text-gray-500">{label}</p>
    </div>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const { triggerTestAlarm } = useAlarm();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getTaskStats()
      .then(({ data }) => setStats(data.stats))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 p-6 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
            <p className="text-gray-500 text-sm mt-1">Welcome back, {user?.name}! Here's your overview.</p>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={triggerTestAlarm} className="btn-secondary flex items-center gap-2 text-sm">
              <FiBell /> Test Alarm
            </button>
            <Link to="/tasks" className="btn-primary flex items-center gap-2 text-sm">
              <FiPlus /> New Task
            </Link>
          </div>
        </div>

        {/* Stats Grid — PDF §5: total, pending, in-progress, completed */}
        {loading ? (
          <div className="text-center py-12 text-gray-400">Loading stats...</div>
        ) : stats ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <StatCard icon={FiList} label="Total Tasks" value={stats.total} color="text-blue-600" bg="bg-blue-50" />
              <StatCard icon={FiClock} label="Pending" value={stats.pending} color="text-gray-600" bg="bg-gray-100" />
              <StatCard icon={FiPlay} label="In Progress" value={stats.inProgress} color="text-blue-500" bg="bg-blue-50" />
              <StatCard icon={FiCheckCircle} label="Completed" value={stats.completed} color="text-green-600" bg="bg-green-50" />
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Completion Rate */}
              <div className="card">
                <div className="flex items-center gap-2 mb-4">
                  <FiTrendingUp className="text-blue-600" />
                  <h2 className="font-semibold text-gray-700">Completion Rate</h2>
                </div>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="text-gray-500">Progress</span>
                  <span className="font-bold text-gray-800">{stats.completionRate}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-3">
                  <div
                    className="bg-blue-500 h-3 rounded-full transition-all"
                    style={{ width: `${stats.completionRate}%` }}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-2">{stats.completed} of {stats.total} tasks completed</p>
              </div>

              {/* Overdue + Priority Breakdown */}
              <div className="card">
                <div className="flex items-center gap-2 mb-4">
                  <FiAlertCircle className="text-red-500" />
                  <h2 className="font-semibold text-gray-700">Attention Needed</h2>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Overdue Tasks</span>
                    <span className={`font-bold text-sm ${stats.overdue > 0 ? 'text-red-500' : 'text-green-600'}`}>
                      {stats.overdue}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">High Priority</span>
                    <span className="font-bold text-sm text-red-500">{stats.byPriority?.HIGH || 0}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Medium Priority</span>
                    <span className="font-bold text-sm text-yellow-600">{stats.byPriority?.MEDIUM || 0}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Low Priority</span>
                    <span className="font-bold text-sm text-green-600">{stats.byPriority?.LOW || 0}</span>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-12 text-gray-400">No stats available.</div>
        )}
      </main>
    </div>
  );
}
