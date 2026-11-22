import { useEffect, useRef, useState } from 'react';
import { FiCheck, FiUpload, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { THEME_PRESETS, useTheme } from '../context/ThemeContext';

const GROUPS = ['Cartoon & Anime', 'Islamic Aesthetic', 'Floral Aesthetic', 'Solid & Minimalist'];

export default function ThemeStudio({ onClose }) {
  const { theme, applyTheme, applyCustomWallpaper, resetTheme } = useTheme();
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const handleThemeSelect = (themeId) => {
    try {
      applyTheme(themeId);
      toast.success('Theme applied.');
      onClose();
    } catch {
      toast.error('Theme applied, but could not be saved in this browser.');
    }
  };

  const handleReset = () => {
    try {
      resetTheme();
      toast.success('Theme reset to Clean Light.');
      onClose();
    } catch {
      toast.error('Theme reset, but could not be saved in this browser.');
    }
  };

  const handleWallpaper = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Choose an image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Choose an image smaller than 2 MB.');
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.onerror = () => {
      setUploading(false);
      toast.error('Unable to read this image.');
    };
    reader.onload = () => {
      try {
        if (typeof reader.result !== 'string') throw new Error('Image did not produce a data URL.');
        applyCustomWallpaper(reader.result);
        toast.success('Custom background applied.');
        onClose();
      } catch (error) {
        console.error('Unable to apply custom wallpaper:', error);
        toast.error('Unable to save this image. Try a smaller file.');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <section
        aria-labelledby="theme-studio-title"
        aria-modal="true"
        className="theme-modal-panel theme-glass-surface max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/60 bg-white p-5 shadow-2xl sm:p-7"
        role="dialog"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 id="theme-studio-title" className="text-xl font-bold text-gray-800">🎨 Visual Theme Studio</h2>
            <p className="mt-1 text-sm text-gray-500">Choose a preset or make your own backdrop.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100" aria-label="Close theme studio">
            <FiX />
          </button>
        </div>

        <div className="space-y-6">
          {GROUPS.map((group) => (
            <section key={group} aria-labelledby={`theme-group-${group.replace(/\W+/g, '-').toLowerCase()}`}>
              <h3 id={`theme-group-${group.replace(/\W+/g, '-').toLowerCase()}`} className="mb-3 text-sm font-semibold text-gray-600">
                {group}
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {THEME_PRESETS.filter((preset) => preset.group === group).map((preset) => {
                  const selected = theme.id === preset.id;
                  return (
                    <button
                      type="button"
                      key={preset.id}
                      onClick={() => handleThemeSelect(preset.id)}
                      aria-pressed={selected}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-md ${
                        selected ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-gray-200'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className="h-10 w-10 shrink-0 rounded-lg border border-black/10"
                          style={{ backgroundColor: preset.background }}
                          aria-hidden="true"
                        />
                        <span className="text-sm font-medium text-gray-700">{preset.name}</span>
                      </span>
                      {selected && <FiCheck className="shrink-0 text-indigo-600" aria-label="Selected" />}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {theme.customWallpaper && (
          <p className="mt-6 rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-800">
            Your custom wallpaper is active.
          </p>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-5">
          <input
            ref={fileInputRef}
            className="sr-only"
            type="file"
            accept="image/*"
            onChange={handleWallpaper}
            aria-label="Upload a custom background image"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="btn-primary flex items-center gap-2"
          >
            <FiUpload />
            {uploading ? 'Uploading...' : '+ Upload Custom Background'}
          </button>
          <button type="button" onClick={handleReset} className="btn-secondary">
            Reset
          </button>
        </div>
      </section>
    </div>
  );
}
