import React, { useRef, useState } from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import {
  X,
  Database,
  Shield,
  Clock,
  Download,
  Upload,
  Lock,
  HardDrive,
  Trash2,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';

function formatBytes(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const VaultSettingsDialog: React.FC = () => {
  const {
    isVaultSettingsOpen,
    closeVaultSettingsDialog,
    storageStats,
    storagePreference,
    setStoragePreference,
    autoLockMinutes,
    setAutoLockMinutes,
    unlockedFolderIds,
    lockAllSecretFolders,
    exportDatabaseBackup,
    inspectBackupFile,
    importDatabaseBackup,
    importEncryptedDatabaseBackup,
    openImportModal,
    openExportModal,
    clearVaultDatabase,
    addToast,
  } = useBookmarks();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');
  const [importStatus, setImportStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [pendingEncryptedRaw, setPendingEncryptedRaw] = useState<string | null>(null);
  const [pendingEncryptedFileName, setPendingEncryptedFileName] = useState<string>('');
  const [backupPassword, setBackupPassword] = useState<string>('');
  const [showBackupPassword, setShowBackupPassword] = useState<boolean>(false);
  const [confirmClear, setConfirmClear] = useState<boolean>(false);
  const [busy, setBusy] = useState(false);

  if (!isVaultSettingsOpen) return null;

  const handleExportJson = async () => {
    try {
      setBusy(true);
      const json = await exportDatabaseBackup();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);

      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `independent-bookmarks-backup-${dateStr}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      addToast('Exported JSON database backup', 'success');
    } catch (err: any) {
      addToast(err.message || 'Failed to export backup', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setBusy(true);
      setImportStatus(null);
      setPendingEncryptedRaw(null);
      setBackupPassword('');
      const text = await file.text();
      const info = inspectBackupFile(text);

      if (info.isEncrypted) {
        setPendingEncryptedRaw(text);
        setPendingEncryptedFileName(file.name);
        setBusy(false);
        e.target.value = '';
        return;
      }

      const result = await importDatabaseBackup(text, importMode);
      setImportStatus({
        type: 'success',
        message: `Restored ${result.foldersImported} folder(s) and ${result.linksImported} link(s) (${importMode}).`,
      });
    } catch (err: any) {
      setImportStatus({
        type: 'error',
        message: err.message || 'Invalid backup file.',
      });
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleDecryptAndRestore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingEncryptedRaw) return;
    if (!backupPassword) {
      setImportStatus({
        type: 'error',
        message: 'Enter the encryption password for this backup file.',
      });
      return;
    }

    try {
      setBusy(true);
      setImportStatus(null);
      const result = await importEncryptedDatabaseBackup(
        pendingEncryptedRaw,
        backupPassword,
        importMode
      );
      setPendingEncryptedRaw(null);
      setPendingEncryptedFileName('');
      setBackupPassword('');
      setImportStatus({
        type: 'success',
        message: `Decrypted & restored ${result.foldersImported} folder(s) and ${result.linksImported} link(s) (${importMode}).`,
      });
    } catch (err: any) {
      setImportStatus({
        type: 'error',
        message: err.message || 'Incorrect password or corrupted encrypted backup.',
      });
    } finally {
      setBusy(false);
    }
  };

  const autoLockOptions = [
    { value: 1, label: '1 minute' },
    { value: 5, label: '5 minutes' },
    { value: 15, label: '15 minutes' },
    { value: 30, label: '30 minutes' },
    { value: 60, label: '1 hour' },
    { value: 0, label: 'Never' },
  ];

  return (
    <div
      id="vault-settings-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 dark:bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={closeVaultSettingsDialog}
    >
      <div
        id="vault-settings-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="vault-settings-title"
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl shadow-slate-900/15 dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-100 p-6 max-h-[90vh] overflow-y-auto custom-scrollbar"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800/80 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg border bg-blue-50 border-blue-200 text-blue-600 dark:bg-blue-500/15 dark:border-blue-500/30 dark:text-blue-400 flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="vault-settings-title"
                className="text-sm font-semibold text-slate-900 dark:text-white"
              >
                Independent Storage, Security &amp; Backup
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Isolated extension database — zero native browser bookmark sync
              </p>
            </div>
          </div>
          <button
            id="close-vault-settings-btn"
            type="button"
            onClick={closeVaultSettingsDialog}
            className="p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-5 text-xs">
          {/* Independent Storage Engine Section */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400" />
                <span>Independent Storage Engine</span>
              </h3>
              {storageStats && (
                <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {formatBytes(storageStats.estimatedBytes)} · {storageStats.totalFolders} folders ·{' '}
                  {storageStats.totalPublicLinks} public links
                </span>
              )}
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/60 space-y-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500 dark:text-slate-400">Active Backend</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {storageStats?.backendLabel || 'Initializing...'}
                  {storageStats?.offloadedToIndexedDB ? ' (Auto-offloaded)' : ''}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  id="storage-pref-auto-btn"
                  type="button"
                  onClick={() => setStoragePreference('auto')}
                  className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                    storagePreference === 'auto'
                      ? 'border-blue-500 bg-blue-50 text-blue-900 dark:bg-blue-600/20 dark:text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="font-semibold">Auto Extension Storage</div>
                  <div className="text-[10px] opacity-75">
                    Uses chrome/browser.storage.local + IndexedDB overflow
                  </div>
                </button>
                <button
                  id="storage-pref-idb-btn"
                  type="button"
                  onClick={() => setStoragePreference('indexeddb')}
                  className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                    storagePreference === 'indexeddb'
                      ? 'border-blue-500 bg-blue-50 text-blue-900 dark:bg-blue-600/20 dark:text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="font-semibold">IndexedDB Direct</div>
                  <div className="text-[10px] opacity-75">
                    Optimized for very large bookmark libraries
                  </div>
                </button>
              </div>
            </div>
          </section>

          {/* Private Folder Encryption & Auto-Lock */}
          <section className="space-y-2.5 pt-1 border-t border-slate-200 dark:border-slate-800/80">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                <span>Private Folder Encryption &amp; Auto-Lock</span>
              </h3>
              <span className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                PBKDF2 · AES-256-GCM
              </span>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/60 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
                  <div>
                    <div className="font-medium text-slate-800 dark:text-slate-200">
                      Inactivity Auto-Lock Timeout
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Automatically wipes decryption keys when idle
                    </div>
                  </div>
                </div>
                <select
                  id="autolock-minutes-select"
                  value={autoLockMinutes}
                  onChange={e => setAutoLockMinutes(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white text-xs focus:outline-none focus:border-violet-500"
                >
                  {autoLockOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {unlockedFolderIds.size > 0 && (
                <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                    {unlockedFolderIds.size} private folder
                    {unlockedFolderIds.size === 1 ? '' : 's'} currently unlocked
                  </span>
                  <button
                    id="settings-lock-all-private-btn"
                    type="button"
                    onClick={() => lockAllSecretFolders(false)}
                    className="px-2.5 py-1 rounded-md border border-violet-300 bg-violet-50 hover:bg-violet-100 text-violet-800 dark:border-violet-500/40 dark:bg-violet-500/15 dark:hover:bg-violet-500/25 dark:text-violet-300 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Lock All Now</span>
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* JSON Backup & Restore */}
          <section className="space-y-2.5 pt-1 border-t border-slate-200 dark:border-slate-800/80">
            <h3 className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>JSON Database Backup &amp; Restore</span>
            </h3>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/60 space-y-3">
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                Export your entire independent database (folders, links, tags, notes, favorites, and
                encrypted private vaults) as a portable JSON file.
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  id="export-json-backup-btn"
                  type="button"
                  disabled={busy}
                  onClick={handleExportJson}
                  className="flex-1 min-w-[160px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-semibold transition-colors disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export JSON Backup</span>
                </button>

                <button
                  id="import-json-backup-btn"
                  type="button"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 min-w-[160px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-100 font-semibold transition-colors disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Restore JSON / .enc.json</span>
                </button>
                <input
                  ref={fileInputRef}
                  id="import-json-file-input"
                  type="file"
                  accept=".json,.enc.json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {pendingEncryptedRaw && (
                <form
                  id="settings-encrypted-restore-form"
                  onSubmit={handleDecryptAndRestore}
                  className="p-3 rounded-lg border border-violet-300 bg-violet-50/70 dark:border-violet-500/40 dark:bg-violet-950/25 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-violet-900 dark:text-violet-200 flex items-center gap-1.5 truncate">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Encrypted Backup: {pendingEncryptedFileName}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPendingEncryptedRaw(null);
                        setBackupPassword('');
                      }}
                      className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <input
                        id="settings-encrypted-restore-pwd-input"
                        type={showBackupPassword ? 'text' : 'password'}
                        value={backupPassword}
                        onChange={e => setBackupPassword(e.target.value)}
                        placeholder="Enter backup decryption password..."
                        className="w-full pl-2.5 pr-8 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white focus:outline-none focus:border-violet-500"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => setShowBackupPassword(!showBackupPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        aria-label="Toggle password visibility"
                      >
                        {showBackupPassword ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <button
                      id="settings-encrypted-restore-submit-btn"
                      type="submit"
                      disabled={busy}
                      className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold disabled:opacity-50 flex items-center gap-1 shrink-0"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Decrypt &amp; Restore</span>
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  id="settings-open-browser-import-btn"
                  type="button"
                  onClick={() => openImportModal()}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-800 dark:border-blue-500/30 dark:bg-blue-600/15 dark:hover:bg-blue-600/25 dark:text-blue-300 font-semibold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Import Browser / HTML...</span>
                </button>
                <button
                  id="settings-open-export-modal-btn"
                  type="button"
                  onClick={() => openExportModal(null)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-600/15 dark:hover:bg-emerald-600/25 dark:text-emerald-300 font-semibold transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Export Folders / Encrypted...</span>
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] pt-1">
                <span className="text-slate-500 dark:text-slate-400">Restore Mode:</span>
                <div className="flex items-center gap-1 p-0.5 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                      importMode === 'replace'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    Replace All
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('merge')}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                      importMode === 'merge'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    Merge Into Existing
                  </button>
                </div>
              </div>

              {importStatus && (
                <div
                  className={`flex items-center gap-1.5 p-2 rounded-lg border text-[11px] ${
                    importStatus.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-300'
                      : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300'
                  }`}
                >
                  {importStatus.type === 'success' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{importStatus.message}</span>
                </div>
              )}
            </div>
          </section>

          {/* Footer Clear / Done */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800/80 gap-2">
            {confirmClear ? (
              <div className="flex items-center gap-2">
                <button
                  id="settings-confirm-clear-vault-btn"
                  type="button"
                  onClick={async () => {
                    await clearVaultDatabase();
                    setConfirmClear(false);
                    closeVaultSettingsDialog();
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Confirm Clear All</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                id="settings-clear-vault-btn"
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 dark:border-red-900/40 dark:bg-red-950/20 dark:hover:bg-red-900/30 dark:text-red-400 font-medium transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Vault Data</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setConfirmClear(false);
                closeVaultSettingsDialog();
              }}
              className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-800 dark:hover:bg-slate-700 font-medium transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
