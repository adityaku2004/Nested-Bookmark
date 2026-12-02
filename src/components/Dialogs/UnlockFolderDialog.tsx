import React, { useState, useEffect } from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { Lock, X, Eye, EyeOff, AlertCircle, ShieldCheck } from 'lucide-react';

export const UnlockFolderDialog: React.FC = () => {
  const {
    folderToUnlock,
    closeUnlockDialog,
    unlockFolder,
  } = useBookmarks();

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (folderToUnlock) {
      setPassword('');
      setShowPassword(false);
      setError(null);
      setVerifying(false);
    }
  }, [folderToUnlock]);

  if (!folderToUnlock) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError('Please enter the folder password');
      return;
    }

    setVerifying(true);
    setError(null);
    const ok = await unlockFolder(folderToUnlock.id, password);
    setVerifying(false);

    if (ok) {
      closeUnlockDialog();
    } else {
      setError('Incorrect password. Please try again.');
    }
  };

  return (
    <div
      id="unlock-folder-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 dark:bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={closeUnlockDialog}
    >
      <div
        id="unlock-folder-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="unlock-folder-title"
        className="w-full max-w-sm rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl shadow-slate-900/15 dark:border-violet-500/40 dark:bg-slate-900/95 dark:text-slate-100 dark:shadow-violet-950/30 p-6"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800/80 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg border bg-violet-50 border-violet-200 text-violet-600 dark:bg-violet-500/15 dark:border-violet-500/30 dark:text-violet-400 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="unlock-folder-title"
                className="text-sm font-semibold truncate text-slate-900 dark:text-white"
              >
                Unlock Secret Folder
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                &ldquo;{folderToUnlock.title}&rdquo; is password-protected
              </p>
            </div>
          </div>
          <button
            id="close-unlock-folder-btn"
            type="button"
            onClick={closeUnlockDialog}
            className="p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="unlock-folder-password-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Enter Password
            </label>
            <div className="relative">
              <input
                id="unlock-folder-password-input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Folder password"
                className={`w-full pl-3 pr-9 py-2 text-xs rounded-lg border focus:outline-none focus:ring-1 transition-colors ${
                  error
                    ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-white'
                    : 'border-slate-300 bg-slate-50 text-slate-900 focus:bg-white focus:border-violet-500 focus:ring-violet-500 dark:border-slate-700 dark:bg-slate-950/80 dark:text-white dark:placeholder-slate-500'
                }`}
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPassword(prev => !prev)}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {error && (
              <p
                id="unlock-folder-error"
                className="mt-1.5 text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800/80">
            <button
              id="cancel-unlock-folder-btn"
              type="button"
              onClick={closeUnlockDialog}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              id="submit-unlock-folder-btn"
              type="submit"
              disabled={verifying || !password}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-violet-600 hover:bg-violet-700 dark:hover:bg-violet-500 disabled:opacity-50 text-white transition-colors shadow-xs flex items-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{verifying ? 'Verifying...' : 'Unlock'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
