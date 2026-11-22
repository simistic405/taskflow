import { useEffect, useState, useCallback, useRef } from 'react';
import { format } from 'date-fns';
import { getTasks, createTask, createTaskFromPrompt, updateTask, deleteTask } from '../services/task.service';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm';
import Sidebar from '../components/Sidebar';
import toast from 'react-hot-toast';
import { FiPlus, FiSearch, FiMic, FiLoader } from 'react-icons/fi';

const PRIORITIES = ['', 'HIGH', 'MEDIUM', 'LOW'];
const STATUSES = ['', 'PENDING', 'IN_PROGRESS', 'COMPLETED'];
const VOICE_LANGUAGES = [
  { code: 'auto', label: '🌐 Auto / Browser Default' },
  { code: 'en-US', label: '🌐 English (US)' },
  { code: 'bn-BD', label: '🌐 বাংলা (Bangladesh)' },
  { code: 'hi-IN', label: '🌐 हिन्दी (India)' },
  { code: 'ar-SA', label: '🌐 العربية (Saudi Arabia)' },
  { code: 'ar-AE', label: '🌐 العربية (UAE)' },
  { code: 'es-ES', label: '🌐 Español (Spain)' },
  { code: 'es-MX', label: '🌐 Español (Mexico)' },
  { code: 'fr-FR', label: '🌐 Français (France)' },
  { code: 'de-DE', label: '🌐 Deutsch (Germany)' },
  { code: 'pt-BR', label: '🌐 Português (Brazil)' },
  { code: 'ru-RU', label: '🌐 Русский (Russia)' },
  { code: 'zh-CN', label: '🌐 中文 (Mandarin - China)' },
  { code: 'ja-JP', label: '🌐 日本語 (Japan)' },
  { code: 'ko-KR', label: '🌐 한국어 (Korea)' },
  { code: 'tr-TR', label: '🌐 Türkçe (Turkey)' },
  { code: 'id-ID', label: '🌐 Bahasa Indonesia' },
  { code: 'ur-PK', label: '🌐 اردو (Pakistan)' },
  { code: 'it-IT', label: '🌐 Italiano (Italy)' },
  { code: 'vi-VN', label: '🌐 Tiếng Việt (Vietnam)' },
  { code: 'th-TH', label: '🌐 ไทย (Thailand)' },
  { code: 'ms-MY', label: '🌐 Melayu (Malaysia)' },
];

const readPreferredVoiceLanguage = () => {
  try {
    const savedLanguage = localStorage.getItem('taskflow_voice_language');
    return VOICE_LANGUAGES.some(({ code }) => code === savedLanguage) ? savedLanguage : 'auto';
  } catch (error) {
    console.error('Unable to read preferred voice language:', error);
    return 'auto';
  }
};

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [voiceLanguage, setVoiceLanguage] = useState(readPreferredVoiceLanguage);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const [showForm, setShowForm] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });

  // Filters (PDF §5 — search and filter module)
  const [filters, setFilters] = useState({ search: '', status: '', priority: '' });

  const fetchTasks = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 12 };
      if (filters.search) params.search = filters.search;
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      const { data } = await getTasks(params);
      setTasks(data.data);
      setPagination(data.pagination);
    } catch (err) {
      toast.error('Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchTasks(1); }, [fetchTasks]);

  useEffect(() => {
    try {
      localStorage.setItem('taskflow_voice_language', voiceLanguage);
    } catch (error) {
      console.error('Unable to save preferred voice language:', error);
    }
  }, [voiceLanguage]);

  useEffect(() => () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (error) {
        console.error('Unable to stop speech recognition:', error);
      }
      recognitionRef.current = null;
    }
  }, []);

  const handleCreate = async (formData) => {
    setFormLoading(true);
    try {
      await createTask(formData);
      toast.success('Task created!');
      setShowForm(false);
      fetchTasks(1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleUpdate = async (formData) => {
    setFormLoading(true);
    try {
      await updateTask(editTask.id, formData);
      toast.success('Task updated!');
      setEditTask(null);
      fetchTasks(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update task.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await deleteTask(id);
      toast.success('Task deleted.');
      fetchTasks(pagination.page);
    } catch {
      toast.error('Failed to delete task.');
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await updateTask(id, { status });
      toast.success(`Task marked as ${status.replace('_', ' ').toLowerCase()}.`);
      fetchTasks(pagination.page);
    } catch {
      toast.error('Failed to update status.');
    }
  };

  const handleAiCreate = async (event) => {
    event.preventDefault();
    if (!aiPrompt.trim()) return;

    setAiLoading(true);
    try {
      const { data } = await createTaskFromPrompt(aiPrompt.trim());
      const { task } = data;
      const dueDate = task.dueDate
        ? format(new Date(task.dueDate), 'MMM d, yyyy h:mm a')
        : 'No due date';
      const parserNote = data.parser === 'gemini' ? '' : ' · Smart parser';
      toast.success(
        `${task.title} · ${task.priority} · ${task.category || 'None'} · ${dueDate}${parserNote}`,
        { duration: 7000 }
      );
      setAiPrompt('');
      await fetchTasks(1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create a task from your prompt.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Speech recognition is not supported in this browser.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = voiceLanguage === 'auto'
      ? (navigator.language || 'en-US')
      : voiceLanguage;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event) => {
      let transcript = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        if (event.results[index].isFinal) transcript += event.results[index][0].transcript;
      }
      if (transcript.trim()) {
        setAiPrompt((current) => [current.trim(), transcript.trim()].filter(Boolean).join(' '));
      }
    };
    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        toast.error(`Speech recognition failed: ${event.error}`);
      }
    };
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (error) {
      setIsListening(false);
      console.error('Unable to start speech recognition:', error);
      toast.error('Unable to start the microphone. Check browser permissions.');
    }
  };

  const handleFilterChange = (e) => {
    setFilters((p) => ({ ...p, [e.target.name]: e.target.value }));
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 max-w-6xl mx-auto">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">My Tasks</h1>
            <p className="text-sm text-gray-500 mt-0.5">{pagination.total} tasks total</p>
          </div>
          <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2 text-sm">
            <FiPlus /> New Task
          </button>
        </div>

        {/* Filters — PDF §5 Search and Filter */}
        <div className="max-w-6xl mx-auto mb-6 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-48">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
            <input
              name="search"
              value={filters.search}
              onChange={handleFilterChange}
              placeholder="Search by title..."
              className="input-field pl-9"
            />
          </div>
          <select name="status" value={filters.status} onChange={handleFilterChange} className="input-field w-auto">
            <option value="">All Statuses</option>
            {STATUSES.filter(Boolean).map((s) => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
          <select name="priority" value={filters.priority} onChange={handleFilterChange} className="input-field w-auto">
            <option value="">All Priorities</option>
            {PRIORITIES.filter(Boolean).map((p) => (
              <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>
            ))}
          </select>
        </div>

        {/* Multilingual natural-language task creator */}
        <form
          onSubmit={handleAiCreate}
          className="ai-quick-add theme-glass-surface max-w-6xl mx-auto mb-6 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-blue-50 p-4 shadow-sm sm:p-5"
        >
          <div className="mb-3">
            <h2 className="font-semibold text-gray-800">✨ AI Quick Add</h2>
            <p className="mt-1 text-xs text-gray-500">
              Speak or type your task in any language. Voice language is saved on this device.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={aiPrompt}
              onChange={(event) => setAiPrompt(event.target.value)}
              className="input-field min-w-0 flex-1 bg-white"
              placeholder="Type or speak a task in any language..."
              aria-label="Describe your task in any language"
              required
            />
            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <button
                type="button"
                onClick={handleVoiceInput}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                  isListening
                    ? 'animate-pulse border-red-600 bg-red-600 text-white'
                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                }`}
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                title={isListening ? 'Listening... / শুনছে...' : 'Voice input / কণ্ঠে বলুন'}
              >
                <FiMic />
              </button>
              <select
                value={voiceLanguage}
                onChange={(event) => setVoiceLanguage(event.target.value)}
                disabled={isListening}
                className="input-field min-w-0 flex-1 bg-white text-sm sm:w-56 sm:flex-none"
                aria-label="Voice recognition language"
              >
                {VOICE_LANGUAGES.map(({ code, label }) => (
                  <option key={code} value={code}>{label}</option>
                ))}
              </select>
              <button
                type="submit"
                disabled={aiLoading || !aiPrompt.trim()}
                className="btn-primary flex flex-1 items-center justify-center gap-2 whitespace-nowrap sm:flex-none"
              >
                {aiLoading ? <FiLoader className="animate-spin" /> : '✨'}
                {aiLoading ? 'Creating... / তৈরি হচ্ছে' : 'Auto-Create'}
              </button>
            </div>
          </div>
        </form>

        {/* Task Grid */}
        <div className="max-w-6xl mx-auto">
          {loading ? (
            <div className="text-center py-16 text-gray-400">Loading tasks...</div>
          ) : tasks.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-gray-400 mb-4">No tasks found.</p>
              <button onClick={() => setShowForm(true)} className="btn-primary text-sm">
                Create your first task
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onEdit={(t) => setEditTask(t)}
                  onDelete={handleDelete}
                  onStatusChange={handleStatusChange}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => fetchTasks(p)}
                  className={`w-9 h-9 rounded-lg text-sm font-medium ${
                    p === pagination.page
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Task Form Modal */}
      {(showForm || editTask) && (
        <TaskForm
          task={editTask}
          onSubmit={editTask ? handleUpdate : handleCreate}
          onClose={() => { setShowForm(false); setEditTask(null); }}
          loading={formLoading}
        />
      )}
    </div>
  );
}
