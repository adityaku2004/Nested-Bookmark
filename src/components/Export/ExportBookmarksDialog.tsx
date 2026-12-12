import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Upload,
  Folder,
  Layers,
  FileCode2,
  FileJson,
  Shield,
  Lock,
  LockOpen,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  KeyRound,
  Download,
} from 'lucide-react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import {
  buildDefaultExportFileName,
  ExportExecutionResult,
  ExportFormat,
  ExportProgressState,
  ExportScopeInspection,
  ExportScopeType,
  normalizeExportFileName,
} from '../../services/export/bookmarkExportService';
import { FolderSelector } from '../FolderSelector/FolderSelector';

export const ExportBookmarksDialog: React.FC = () => {
  const {
    isExportModalOpen,
    exportInitialFolderId,
    closeExportModal,
    tree,
    inspectExportScope,
    verifyExportFolderPassword,
    executeBookmarkExport,
  } = useBookmarks();

  const [scopeMode, setScopeMode] = useState<'entire_root' | 'selected_folder'>('entire_root');
  const [targetFolderId, setTargetFolderId] = useState<string | null>(null);
  const [includeSubfolders, setIncludeSubfolders] = useState<boolean>(true);
  const [format, setFormat] = useState<ExportFormat>('html');

  const [fileName, setFileName] = useState<string>('nested-bookmarks-export.html');
  const [fileNameEdited, setFileNameEdited] = useState<boolean>(false);

  // Per-secret-folder password state (held only inside dialog memory while open, wiped on close/complete)
  const [draftPasswords, setDraftPasswords] = useState<Record<string, string>>({});
  const [verifiedPasswords, setVerifiedPasswords] = useState<Record<string, string>>({});
  const [folderVerifyErrors, setFolderVerifyErrors] = useState<Record<string, string>>({});
  const [verifyingFolderId, setVerifyingFolderId] = useState<string | null>(null);
  const [showFolderPwds, setShowFolderPwds] = useState<Record<string, boolean>>({});

  const [excludeSecretFolders, setExcludeSecretFolders] = useState<boolean>(false);
  const [allowPlaintextSecrets, setAllowPlaintextSecrets] = useState<boolean>(false);

  // Encrypted JSON Backup passphrase state
  const [encPassword, setEncPassword] = useState<string>('');
  const [encConfirmPassword, setEncConfirmPassword] = useState<string>('');
  const [showEncPassword, setShowEncPassword] = useState<boolean>(false);

  const [inspection, setInspection] = useState<ExportScopeInspection | null>(null);
  const [inspecting, setInspecting] = useState<boolean>(false);
  const [inspectError, setInspectError] = useState<string | null>(null);

  const [progress, setProgress] = useState<ExportProgressState | null>(null);
  const [exportResult, setExportResult] = useState<ExportExecutionResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // Reset clean state whenever dialog opens/closes
  useEffect(() => {
    if (!isExportModalOpen) {
      // Explicitly wipe all transient sensitive strings on close
      setDraftPasswords({});
      setVerifiedPasswords({});
      setEncPassword('');
      setEncConfirmPassword('');
      setFolderVerifyErrors({});
      setShowFolderPwds({});
      return;
    }

    const initialFolder = exportInitialFolderId || null;
    setScopeMode(initialFolder ? 'selected_folder' : 'entire_root');
    setTargetFolderId(initialFolder);
    setIncludeSubfolders(true);
    setFormat('html');
    setFileNameEdited(false);
    setDraftPasswords({});
    setVerifiedPasswords({});
    setFolderVerifyErrors({});
    setVerifyingFolderId(null);
    setShowFolderPwds({});
    setExcludeSecretFolders(false);
    setAllowPlaintextSecrets(false);
    setEncPassword('');
    setEncConfirmPassword('');
    setShowEncPassword(false);
    setProgress(null);
    setExportResult(null);
    setExportError(null);
  }, [isExportModalOpen, exportInitialFolderId]);

  // If user switches to "selected_folder" without an active folder yet, pick first root folder
  useEffect(() => {
    if (!isExportModalOpen) return;
    if (scopeMode === 'selected_folder' && !targetFolderId) {
      const firstFolder = tree.find(n => n.type === 'folder');
      if (firstFolder) {
        setTargetFolderId(firstFolder.id);
      }
    }
  }, [isExportModalOpen, scopeMode, targetFolderId, tree]);

  // Inspect active export scope whenever target, subfolder toggle, format, or verified secret folders change
  useEffect(() => {
    if (!isExportModalOpen) return;
    if (scopeMode === 'selected_folder' && !targetFolderId) {
      setInspection(null);
      return;
    }

    let cancelled = false;
    setInspecting(true);
    setInspectError(null);

    const resolvedScopeType: ExportScopeType =
      scopeMode === 'entire_root' ? 'entire_root' : 'selected_folder';

    inspectExportScope({
      scopeType: resolvedScopeType,
      targetFolderId: scopeMode === 'entire_root' ? null : targetFolderId,
      includeSubfolders: scopeMode === 'entire_root' ? true : includeSubfolders,
      verifiedSecretPasswords: verifiedPasswords,
      format,
    })
      .then(result => {
        if (cancelled) return;
        setInspection(result);
        if (!fileNameEdited) {
          setFileName(result.suggestedFileName);
        } else {
          setFileName(prev => normalizeExportFileName(prev, format));
        }
        // Direct secret targets cannot use excludeSecretFolders
        if (result.targetIsSecret) {
          setExcludeSecretFolders(false);
        }
      })
      .catch(err => {
        if (cancelled) return;
        setInspectError(err?.message || 'Unable to inspect selected export folder.');
        setInspection(null);
      })
      .finally(() => {
        if (!cancelled) setInspecting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    isExportModalOpen,
    scopeMode,
    targetFolderId,
    includeSubfolders,
    format,
    verifiedPasswords,
    fileNameEdited,
    inspectExportScope,
  ]);

  const unverifiedSecretFolders = useMemo(() => {
    if (!inspection) return [];
    return inspection.secretFolders.filter(sf => !verifiedPasswords[sf.id]);
  }, [inspection, verifiedPasswords]);

  const verifiedSecretFoldersCount = useMemo(() => {
    if (!inspection) return 0;
    return inspection.secretFolders.filter(sf => Boolean(verifiedPasswords[sf.id])).length;
  }, [inspection, verifiedPasswords]);

  if (!isExportModalOpen) return null;

  const isExporting =
    progress !== null &&
    progress.phase !== 'completed' &&
    progress.phase !== 'error';

  const handleSafeClose = () => {
    if (isExporting) return;
    closeExportModal();
  };

  const handleVerifySecretPassword = async (folderId: string) => {
    const candidate = draftPasswords[folderId] || '';
    if (!candidate.trim()) {
      setFolderVerifyErrors(prev => ({
        ...prev,
        [folderId]: 'Enter the secret folder password to continue.',
      }));
      return;
    }

    setVerifyingFolderId(folderId);
    setFolderVerifyErrors(prev => {
      const next = { ...prev };
      delete next[folderId];
      return next;
    });

    try {
      const ok = await verifyExportFolderPassword(folderId, candidate, verifiedPasswords);
      if (!ok) {
        setFolderVerifyErrors(prev => ({
          ...prev,
          [folderId]: 'Incorrect password. Please try again.',
        }));
      } else {
        setVerifiedPasswords(prev => ({ ...prev, [folderId]: candidate }));
        setDraftPasswords(prev => {
          const next = { ...prev };
          delete next[folderId];
          return next;
        });
      }
    } catch {
      setFolderVerifyErrors(prev => ({
        ...prev,
        [folderId]: 'Password verification failed.',
      }));
    } finally {
      setVerifyingFolderId(null);
    }
  };

  const triggerBrowserDownload = (result: ExportExecutionResult) => {
    const blob = new Blob([result.content], { type: result.mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = result.fileName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  // Determine whether user is allowed to execute export
  const needsSecretVerification =
    Boolean(inspection?.hasSecretFolders) &&
    unverifiedSecretFolders.length > 0 &&
    !(excludeSecretFolders && !inspection?.targetIsSecret);

  const includingVerifiedSecretsInPlaintext =
    Boolean(inspection?.hasSecretFolders) &&
    verifiedSecretFoldersCount > 0 &&
    !(excludeSecretFolders && !inspection?.targetIsSecret) &&
    (format === 'html' || format === 'json');

  const encPasswordError = (() => {
    if (format !== 'encrypted_json') return null;
    if (encPassword.length < 4) return 'Backup encryption password must be at least 4 characters.';
    if (encPassword !== encConfirmPassword) return 'Backup passwords do not match.';
    return null;
  })();

  const canStartExport =
    !inspecting &&
    !isExporting &&
    Boolean(inspection) &&
    !needsSecretVerification &&
    (!includingVerifiedSecretsInPlaintext || allowPlaintextSecrets) &&
    !encPasswordError;

  const handleStartExport = async () => {
    if (!inspection || !canStartExport) return;
    setExportError(null);
    setExportResult(null);

    const request = {
      scopeType: inspection.scopeType,
      targetFolderId: inspection.targetFolderId,
      includeSubfolders: inspection.includeSubfolders,
      format,
      fileName: fileName.trim() || inspection.suggestedFileName,
      excludeSecretFolders: inspection.targetIsSecret ? false : excludeSecretFolders,
      allowPlaintextSecrets,
      secretFolderPasswords: { ...verifiedPasswords },
      encryptedBackupPassword: format === 'encrypted_json' ? encPassword : undefined,
    };

    try {
      const result = await executeBookmarkExport(request, nextProgress => {
        setProgress(nextProgress);
      });
      setExportResult(result);
      triggerBrowserDownload(result);

      // Clear temporary plaintext password references immediately after completing export
      setDraftPasswords({});
      setVerifiedPasswords({});
      setEncPassword('');
      setEncConfirmPassword('');
    } catch (err: any) {
      const message = err?.message || 'Export failed unexpectedly.';
      setExportError(message);
      setProgress(prev =>
        prev ? { ...prev, phase: 'error', currentLabel: message } : null
      );
    }
  };

  const formatBytes = (bytes: number) => {
    if (!bytes || bytes < 1024) return `${bytes || 0} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div
      id="export-bookmarks-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 dark:bg-black/75 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={handleSafeClose}
    >
      <div
        id="export-bookmarks-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-bookmarks-title"
        className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl shadow-slate-900/15 dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-100 flex flex-col max-h-[90vh] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800/80 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg border bg-emerald-50 border-emerald-200 text-emerald-600 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="export-bookmarks-title"
                className="text-sm font-semibold text-slate-900 dark:text-white truncate"
              >
                Export Bookmarks
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Export root, folders, subfolders, or password-verified secret vaults cleanly
              </p>
            </div>
          </div>

          <button
            id="close-export-modal-btn"
            type="button"
            disabled={isExporting}
            onClick={handleSafeClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors shrink-0"
            aria-label="Close export dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-5 text-xs">
          {exportResult ? (
            <div id="export-complete-summary" className="space-y-4">
              <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/80 dark:border-emerald-500/30 dark:bg-emerald-950/25 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1 min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Export Completed Successfully
                  </h3>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    Your file <span className="font-mono font-semibold">{exportResult.fileName}</span>{' '}
                    ({formatBytes(exportResult.byteSize)}) has been downloaded.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Folders</div>
                  <div className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    {exportResult.folderCount}
                  </div>
                </div>
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Bookmarks</div>
                  <div className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    {exportResult.bookmarkCount}
                  </div>
                </div>
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Format</div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white mt-1.5">
                    {exportResult.format === 'html'
                      ? 'Browser HTML'
                      : exportResult.format === 'json'
                      ? 'JSON Backup'
                      : 'Encrypted AES-256'}
                  </div>
                </div>
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Secret Content
                  </div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white mt-1.5">
                    {exportResult.includesSecrets
                      ? 'Authenticated'
                      : exportResult.excludedSecretCount > 0
                      ? `${exportResult.excludedSecretCount} Excluded`
                      : 'None'}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  id="export-download-again-btn"
                  type="button"
                  onClick={() => triggerBrowserDownload(exportResult)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-100 font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Download File Again</span>
                </button>
                <button
                  id="export-new-btn"
                  type="button"
                  onClick={() => {
                    setExportResult(null);
                    setProgress(null);
                    setAllowPlaintextSecrets(false);
                  }}
                  className="px-3.5 py-2 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300 font-semibold transition-colors"
                >
                  Run Another Export
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* 1. Export Scope */}
              <section className="space-y-2.5">
                <label className="font-semibold text-slate-800 dark:text-slate-200 block">
                  1. Export Scope
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    id="export-scope-root-btn"
                    type="button"
                    disabled={isExporting}
                    onClick={() => {
                      setScopeMode('entire_root');
                      setFileNameEdited(false);
                      setExportError(null);
                    }}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      scopeMode === 'entire_root'
                        ? 'border-blue-500 bg-blue-50 text-blue-900 dark:bg-blue-600/20 dark:text-white'
                        : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold">
                      <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400 shrink-0" />
                      <span>Entire Root Folder</span>
                    </div>
                    <p className="text-[11px] opacity-80 mt-1">
                      Exports your full folder hierarchy across all root folders
                    </p>
                  </button>

                  <button
                    id="export-scope-folder-btn"
                    type="button"
                    disabled={isExporting}
                    onClick={() => {
                      setScopeMode('selected_folder');
                      setFileNameEdited(false);
                      setExportError(null);
                    }}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      scopeMode === 'selected_folder'
                        ? 'border-blue-500 bg-blue-50 text-blue-900 dark:bg-blue-600/20 dark:text-white'
                        : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold">
                      <Folder className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0" />
                      <span>Selected Folder / Subfolder</span>
                    </div>
                    <p className="text-[11px] opacity-80 mt-1">
                      Choose a specific folder, subfolder, or secret folder
                    </p>
                  </button>
                </div>

                {scopeMode === 'selected_folder' && (
                  <div className="space-y-2.5 pt-1">
                    <FolderSelector
                      tree={tree}
                      selectedFolderId={targetFolderId}
                      onSelectFolder={id => {
                        setTargetFolderId(id);
                        setFileNameEdited(false);
                        setExportError(null);
                      }}
                      allowRootLevel={false}
                      showSubfolderCount={true}
                    />

                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                      <input
                        id="export-include-subfolders-checkbox"
                        type="checkbox"
                        checked={includeSubfolders}
                        disabled={isExporting}
                        onChange={e => setIncludeSubfolders(e.target.checked)}
                        className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
                      />
                      <span>
                        Include all nested subfolders (preserves full subfolder hierarchy)
                      </span>
                    </label>
                  </div>
                )}
              </section>

              {/* 2. Export Format */}
              <section className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800/80">
                <label className="font-semibold text-slate-800 dark:text-slate-200 block">
                  2. Export Format
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    id="export-format-html-btn"
                    type="button"
                    disabled={isExporting}
                    onClick={() => {
                      setFormat('html');
                      setFileNameEdited(false);
                      setAllowPlaintextSecrets(false);
                    }}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      format === 'html'
                        ? 'border-blue-500 bg-blue-50 text-blue-950 dark:bg-blue-600/20 dark:text-white'
                        : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      <FileCode2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>HTML (.html)</span>
                    </div>
                    <p className="text-[10px] opacity-80 mt-1">
                      Netscape format compatible with Chrome, Firefox &amp; Safari
                    </p>
                  </button>

                  <button
                    id="export-format-json-btn"
                    type="button"
                    disabled={isExporting}
                    onClick={() => {
                      setFormat('json');
                      setFileNameEdited(false);
                      setAllowPlaintextSecrets(false);
                    }}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      format === 'json'
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-600/20 dark:text-white'
                        : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      <FileJson className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>JSON Backup (.json)</span>
                    </div>
                    <p className="text-[10px] opacity-80 mt-1">
                      Full IDs, tags, notes, timestamps &amp; metadata for restore
                    </p>
                  </button>

                  <button
                    id="export-format-encrypted-btn"
                    type="button"
                    disabled={isExporting}
                    onClick={() => {
                      setFormat('encrypted_json');
                      setFileNameEdited(false);
                      setAllowPlaintextSecrets(false);
                    }}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      format === 'encrypted_json'
                        ? 'border-violet-500 bg-violet-50 text-violet-950 dark:bg-violet-600/20 dark:text-white'
                        : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      <Shield className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                      <span>Encrypted (.enc.json)</span>
                    </div>
                    <p className="text-[10px] opacity-80 mt-1">
                      AES-256-GCM password-locked export with restore verification
                    </p>
                  </button>
                </div>
              </section>

              {/* 3. Live Scope Overview */}
              {inspection && (
                <section className="p-3 rounded-xl border border-slate-200 bg-slate-50/90 dark:border-slate-800 dark:bg-slate-950/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Export Summary: {inspection.targetFolderTitle}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {inspection.isTargetSubfolder
                        ? 'Subfolder Scope'
                        : inspection.scopeType === 'entire_root'
                        ? 'Entire Root'
                        : 'Folder Scope'}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
                    <div className="p-2 rounded-lg bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Folders</div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {inspection.totalFolders}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Nested</div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {inspection.nestedFolders}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Bookmarks</div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {unverifiedSecretFolders.length > 0 && !excludeSecretFolders
                          ? `${inspection.totalBookmarks}+`
                          : inspection.totalBookmarks}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Secret Vaults
                      </div>
                      <div
                        className={`text-sm font-bold ${
                          inspection.hasSecretFolders
                            ? 'text-violet-700 dark:text-violet-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {inspection.secretFolders.length}
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {inspectError && (
                <div className="p-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{inspectError}</span>
                </div>
              )}

              {/* 4. Secret Folder Verification Gate */}
              {inspection?.hasSecretFolders && (
                <section
                  id="export-secret-verification-section"
                  className="p-4 rounded-xl border border-violet-300 bg-violet-50/70 dark:border-violet-500/40 dark:bg-violet-950/20 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <Lock className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
                      <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                          Secret Folder Authentication Required
                        </h3>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                          This export scope contains {inspection.secretFolders.length} password-protected secret folder
                          {inspection.secretFolders.length === 1 ? '' : 's'}. Verify each folder&apos;s password before exporting its encrypted bookmarks
                          {!inspection.targetIsSecret
                            ? ', or opt out to export non-secret folders only.'
                            : '.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {!inspection.targetIsSecret && (
                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-violet-200 bg-white dark:border-violet-500/30 dark:bg-slate-900/80 cursor-pointer select-none">
                      <input
                        id="export-exclude-secrets-checkbox"
                        type="checkbox"
                        checked={excludeSecretFolders}
                        disabled={isExporting}
                        onChange={e => setExcludeSecretFolders(e.target.checked)}
                        className="rounded border-slate-300 dark:border-slate-700 text-violet-600 focus:ring-violet-500"
                      />
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        Exclude secret folders (export non-secret content only)
                      </span>
                    </label>
                  )}

                  {!(excludeSecretFolders && !inspection.targetIsSecret) && (
                    <div className="space-y-2.5">
                      {inspection.secretFolders.map(sf => {
                        const isVerified = Boolean(verifiedPasswords[sf.id]);
                        const isBusy = verifyingFolderId === sf.id;
                        const errMsg = folderVerifyErrors[sf.id];
                        const isVisible = Boolean(showFolderPwds[sf.id]);

                        return (
                          <div
                            key={sf.id}
                            id={`export-secret-folder-row-${sf.id}`}
                            className={`p-3 rounded-lg border transition-colors ${
                              isVerified
                                ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-500/40 dark:bg-emerald-950/20'
                                : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/90'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                {isVerified ? (
                                  <LockOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                ) : (
                                  <Lock className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
                                )}
                                <span className="font-semibold text-slate-900 dark:text-white truncate">
                                  {sf.path}
                                </span>
                              </div>
                              {isVerified ? (
                                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1 shrink-0">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Verified
                                </span>
                              ) : (
                                <span className="text-[11px] text-violet-700 dark:text-violet-300 font-medium shrink-0">
                                  Password required
                                </span>
                              )}
                            </div>

                            {!isVerified && (
                              <div className="space-y-1.5">
                                <div className="flex items-center gap-2">
                                  <div className="relative flex-1">
                                    <input
                                      id={`export-secret-pwd-input-${sf.id}`}
                                      type={isVisible ? 'text' : 'password'}
                                      value={draftPasswords[sf.id] || ''}
                                      onChange={e =>
                                        setDraftPasswords(prev => ({
                                          ...prev,
                                          [sf.id]: e.target.value,
                                        }))
                                      }
                                      onKeyDown={e => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          handleVerifySecretPassword(sf.id);
                                        }
                                      }}
                                      placeholder={`Enter password for "${sf.title}"...`}
                                      className="w-full pl-2.5 pr-8 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500 focus:outline-none focus:border-violet-500 text-xs"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setShowFolderPwds(prev => ({
                                          ...prev,
                                          [sf.id]: !prev[sf.id],
                                        }))
                                      }
                                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                      aria-label="Toggle password visibility"
                                    >
                                      {isVisible ? (
                                        <EyeOff className="w-3.5 h-3.5" />
                                      ) : (
                                        <Eye className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  </div>

                                  <button
                                    id={`export-verify-pwd-btn-${sf.id}`}
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleVerifySecretPassword(sf.id)}
                                    className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold disabled:opacity-50 transition-colors flex items-center gap-1 shrink-0"
                                  >
                                    {isBusy ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <KeyRound className="w-3.5 h-3.5" />
                                    )}
                                    <span>Verify</span>
                                  </button>
                                </div>

                                {errMsg && (
                                  <p
                                    id={`export-secret-pwd-error-${sf.id}`}
                                    className="text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1"
                                  >
                                    <AlertCircle className="w-3 h-3 shrink-0" />
                                    <span>{errMsg}</span>
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Plaintext HTML / JSON Security Warning when verified secrets will be exported unencrypted */}
                  {includingVerifiedSecretsInPlaintext && (
                    <div
                      id="export-plaintext-secret-warning"
                      className="p-3 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-200 space-y-2"
                    >
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <div className="font-semibold">
                            Plaintext Export Warning ({format === 'html' ? 'HTML' : 'Unencrypted JSON'})
                          </div>
                          <p className="text-[11px] leading-relaxed">
                            {format === 'html'
                              ? 'HTML bookmark files are plaintext and cannot enforce password protection.'
                              : 'Standard JSON backup files store unlocked bookmarks in readable text.'}{' '}
                            To keep your secret bookmarks encrypted at rest, use{' '}
                            <button
                              type="button"
                              onClick={() => {
                                setFormat('encrypted_json');
                                setFileNameEdited(false);
                              }}
                              className="underline font-semibold hover:text-amber-700 dark:hover:text-white"
                            >
                              Encrypted JSON Backup (.enc.json)
                            </button>
                            .
                          </p>
                        </div>
                      </div>

                      <label className="flex items-center gap-2 text-[11px] font-medium cursor-pointer select-none pt-1">
                        <input
                          id="export-allow-plaintext-secrets-checkbox"
                          type="checkbox"
                          checked={allowPlaintextSecrets}
                          onChange={e => setAllowPlaintextSecrets(e.target.checked)}
                          className="rounded border-amber-400 text-amber-600 focus:ring-amber-500"
                        />
                        <span>
                          I understand this {format === 'html' ? 'HTML' : 'JSON'} export contains plaintext bookmarks and cannot be password-locked
                        </span>
                      </label>
                    </div>
                  )}
                </section>
              )}

              {/* 5. Encrypted Backup Password Inputs */}
              {format === 'encrypted_json' && (
                <section
                  id="export-encrypted-password-section"
                  className="p-4 rounded-xl border border-violet-200 bg-violet-50/50 dark:border-violet-500/30 dark:bg-violet-950/15 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                      <Shield className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                      <span>Set Backup Encryption Password</span>
                    </div>
                    <span className="text-[10px] font-mono text-violet-700 dark:text-violet-300">
                      PBKDF2 · AES-256-GCM
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Encrypts your entire exported bookmark dataset using Web Crypto API and verifies decryption before saving. Never stored or recoverable without your password.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="relative">
                      <input
                        id="export-enc-password-input"
                        type={showEncPassword ? 'text' : 'password'}
                        value={encPassword}
                        onChange={e => setEncPassword(e.target.value)}
                        placeholder="Backup password (min 4 chars)"
                        className="w-full pl-2.5 pr-8 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500 focus:outline-none focus:border-violet-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEncPassword(!showEncPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        aria-label="Toggle backup password visibility"
                      >
                        {showEncPassword ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <input
                      id="export-enc-confirm-password-input"
                      type={showEncPassword ? 'text' : 'password'}
                      value={encConfirmPassword}
                      onChange={e => setEncConfirmPassword(e.target.value)}
                      placeholder="Confirm backup password"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  {encPasswordError && (encPassword.length > 0 || encConfirmPassword.length > 0) && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{encPasswordError}</span>
                    </p>
                  )}
                </section>
              )}

              {/* 6. File Name Customization */}
              <section className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800/80">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="export-filename-input"
                    className="font-semibold text-slate-800 dark:text-slate-200"
                  >
                    3. Output File Name
                  </label>
                  {fileNameEdited && (
                    <button
                      type="button"
                      onClick={() => {
                        setFileNameEdited(false);
                        if (inspection) {
                          setFileName(
                            buildDefaultExportFileName(
                              inspection.scopeType,
                              inspection.targetFolderTitle,
                              format
                            )
                          );
                        }
                      }}
                      className="text-[11px] text-blue-600 hover:underline dark:text-blue-400"
                    >
                      Reset default
                    </button>
                  )}
                </div>
                <input
                  id="export-filename-input"
                  type="text"
                  value={fileName}
                  disabled={isExporting}
                  onChange={e => {
                    setFileNameEdited(true);
                    setFileName(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 font-mono text-xs focus:outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </section>

              {/* Progress Indicator */}
              {progress && progress.phase !== 'error' && (
                <section
                  id="export-progress-card"
                  className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/70 dark:border-blue-500/30 dark:bg-blue-950/20 space-y-2"
                >
                  <div className="flex items-center justify-between font-medium text-slate-900 dark:text-white">
                    <span className="truncate">{progress.currentLabel || 'Exporting...'}</span>
                    <span className="font-mono tabular-nums text-blue-700 dark:text-blue-300">
                      {progress.percent}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 dark:bg-blue-500 transition-all duration-150"
                      style={{ width: `${progress.percent}%` }}
                    />
                  </div>
                </section>
              )}

              {exportError && (
                <div
                  id="export-error-banner"
                  className="p-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300 flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{exportError}</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/80 dark:border-slate-800/80 dark:bg-slate-950/60 flex items-center justify-between gap-3 shrink-0">
          <button
            id="export-cancel-btn"
            type="button"
            disabled={isExporting}
            onClick={handleSafeClose}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 text-xs font-medium disabled:opacity-50 transition-colors"
          >
            {exportResult ? 'Close' : 'Cancel'}
          </button>

          {!exportResult && (
            <button
              id="export-start-btn"
              type="button"
              disabled={!canStartExport}
              onClick={handleStartExport}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 transition-colors shadow-xs"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Exporting...</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {format === 'encrypted_json'
                      ? 'Encrypt & Export Backup'
                      : format === 'json'
                      ? 'Export JSON Backup'
                      : 'Export Bookmarks HTML'}
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
