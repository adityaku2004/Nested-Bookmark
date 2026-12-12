import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  X,
  Download,
  FileCode2,
  FolderTree,
  SlidersHorizontal,
  Eye,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Shield,
  Lock,
  LockOpen,
  Folder,
  FolderPlus,
  Layers,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
  Info,
  FileJson,
  KeyRound,
  EyeOff,
} from 'lucide-react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import {
  ImportAdapterResult,
  ImportDestinationConfig,
  ImportExecutionResult,
  ImportOptions,
  ImportPreviewFolderNode,
  ImportPreviewSummary,
  ImportProgressState,
  ImportSourceType,
} from '../../services/import/importTypes';
import {
  importFromChromeBookmarks,
  isChromeNativeImportAvailable,
} from '../../services/import/chromeBookmarkImportAdapter';
import {
  importFromFirefoxBookmarks,
  isFirefoxNativeImportAvailable,
} from '../../services/import/firefoxBookmarkImportAdapter';
import { importFromHtmlBookmarks } from '../../services/import/htmlBookmarkImportAdapter';
import {
  buildImportPreview,
  countSelectedItems,
  DEFAULT_IMPORT_OPTIONS,
  getAllSourceIds,
} from '../../services/import/bookmarkImportService';
import { FolderSelector } from '../FolderSelector/FolderSelector';
import { NativeFolderBrowser } from './NativeFolderBrowser';
import { findNodeById, getLockingAncestor, getNodePath } from '../../utils/treeUtils';

type WizardStep = 'source' | 'browse' | 'destination' | 'preview' | 'progress';

const STEP_LABELS: Array<{ id: WizardStep; label: string }> = [
  { id: 'source', label: '1. Source' },
  { id: 'browse', label: '2. Select' },
  { id: 'destination', label: '3. Destination & Options' },
  { id: 'preview', label: '4. Preview' },
  { id: 'progress', label: '5. Import' },
];

export const ImportBookmarksDialog: React.FC = () => {
  const {
    isImportModalOpen,
    importDefaultDestinationId,
    closeImportModal,
    tree,
    selectedFolderId,
    setSelectedFolderId,
    unlockedFolderIds,
    unlockFolder,
    getVaultNormalizedUrls,
    executeBrowserBookmarkImport,
    inspectBackupFile,
    importDatabaseBackup,
    importEncryptedDatabaseBackup,
  } = useBookmarks();

  const htmlFileInputRef = useRef<HTMLInputElement | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<WizardStep>('source');
  const [loadingSource, setLoadingSource] = useState<ImportSourceType | null>(null);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [adapterResult, setAdapterResult] = useState<ImportAdapterResult | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  const [destination, setDestination] = useState<ImportDestinationConfig>({
    mode: 'existing',
    existingFolderId: selectedFolderId,
    newFolderTitle: 'Imported Bookmarks',
    newFolderParentId: null,
    newFolderIsSecret: false,
    newFolderPassword: '',
  });
  const [newFolderConfirmPassword, setNewFolderConfirmPassword] = useState('');
  const [inlineUnlockPassword, setInlineUnlockPassword] = useState('');
  const [inlineUnlockError, setInlineUnlockError] = useState<string | null>(null);
  const [unlockingInline, setUnlockingInline] = useState(false);

  const [options, setOptions] = useState<ImportOptions>(DEFAULT_IMPORT_OPTIONS);
  const [previewSummary, setPreviewSummary] = useState<ImportPreviewSummary | null>(null);
  const [buildingPreview, setBuildingPreview] = useState(false);
  const [showUnsupportedDetails, setShowUnsupportedDetails] = useState(false);
  const [safetyAcknowledged, setSafetyAcknowledged] = useState(false);

  const [progress, setProgress] = useState<ImportProgressState | null>(null);
  const [executionResult, setExecutionResult] = useState<ImportExecutionResult | null>(null);
  const [executionError, setExecutionError] = useState<string | null>(null);

  // Encrypted / JSON backup restore inside Import Wizard
  const [backupRestoreMode, setBackupRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [pendingBackupRaw, setPendingBackupRaw] = useState<string | null>(null);
  const [pendingBackupName, setPendingBackupName] = useState<string>('');
  const [backupRestorePwd, setBackupRestorePwd] = useState<string>('');
  const [showBackupRestorePwd, setShowBackupRestorePwd] = useState<boolean>(false);
  const [backupRestoreBusy, setBackupRestoreBusy] = useState<boolean>(false);
  const [backupRestoreMsg, setBackupRestoreMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const chromeAvailable = isChromeNativeImportAvailable();
  const firefoxAvailable = isFirefoxNativeImportAvailable();

  useEffect(() => {
    if (!isImportModalOpen) {
      setPendingBackupRaw(null);
      setBackupRestorePwd('');
      return;
    }
    const defaultDest =
      importDefaultDestinationId !== undefined ? importDefaultDestinationId : selectedFolderId;
    setStep('source');
    setLoadingSource(null);
    setSourceError(null);
    setAdapterResult(null);
    setSelectedIds(new Set());
    setDestination({
      mode: defaultDest ? 'existing' : 'root',
      existingFolderId: defaultDest,
      newFolderTitle: 'Imported Bookmarks',
      newFolderParentId: null,
      newFolderIsSecret: false,
      newFolderPassword: '',
    });
    setNewFolderConfirmPassword('');
    setInlineUnlockPassword('');
    setInlineUnlockError(null);
    setOptions(DEFAULT_IMPORT_OPTIONS);
    setPreviewSummary(null);
    setShowUnsupportedDetails(false);
    setSafetyAcknowledged(false);
    setProgress(null);
    setExecutionResult(null);
    setExecutionError(null);
    setPendingBackupRaw(null);
    setPendingBackupName('');
    setBackupRestorePwd('');
    setBackupRestoreMsg(null);
  }, [isImportModalOpen, importDefaultDestinationId]);

  const selectedCounts = useMemo(() => {
    if (!adapterResult) return { folders: 0, bookmarks: 0 };
    return countSelectedItems(adapterResult.roots, selectedIds);
  }, [adapterResult, selectedIds]);

  // Check whether currently selected destination (existing or new parent) involves a locked secret folder
  const lockingDestinationFolder = useMemo(() => {
    if (destination.mode === 'existing' && destination.existingFolderId) {
      return getLockingAncestor(tree, destination.existingFolderId, unlockedFolderIds);
    }
    if (destination.mode === 'new' && destination.newFolderParentId) {
      return getLockingAncestor(tree, destination.newFolderParentId, unlockedFolderIds);
    }
    return null;
  }, [destination, tree, unlockedFolderIds]);

  const destinationMetadata = useMemo(() => {
    if (destination.mode === 'root') {
      return { label: 'Top Level / Root Vault', isSecret: false };
    }
    if (destination.mode === 'existing') {
      if (!destination.existingFolderId) {
        return { label: 'Top Level / Root Vault', isSecret: false };
      }
      const pathNodes = getNodePath(tree, destination.existingFolderId);
      const label =
        pathNodes.length > 0
          ? pathNodes.map(n => n.title).join(' / ')
          : 'Selected Folder';
      const isSecret = pathNodes.some(n => Boolean(n.isSecret));
      return { label, isSecret };
    }
    const parentLabel = destination.newFolderParentId
      ? getNodePath(tree, destination.newFolderParentId)
          .map(n => n.title)
          .join(' / ')
      : 'Root';
    const title = destination.newFolderTitle.trim() || 'Imported Bookmarks';
    const parentHasSecret = destination.newFolderParentId
      ? getNodePath(tree, destination.newFolderParentId).some(n => Boolean(n.isSecret))
      : false;
    return {
      label: `${parentLabel} / ${title}`,
      isSecret: destination.newFolderIsSecret || parentHasSecret,
    };
  }, [destination, tree]);

  if (!isImportModalOpen) return null;

  const isImportingActive =
    step === 'progress' &&
    progress !== null &&
    progress.phase !== 'completed' &&
    progress.phase !== 'error';

  const handleSafeClose = () => {
    if (isImportingActive) return;
    closeImportModal();
  };

  const handleLoadNativeSource = async (source: 'firefox' | 'chrome') => {
    setSourceError(null);
    setLoadingSource(source);
    try {
      const result =
        source === 'firefox'
          ? await importFromFirefoxBookmarks()
          : await importFromChromeBookmarks();

      setAdapterResult(result);
      setSelectedIds(new Set(getAllSourceIds(result.roots)));
      setDestination(prev => ({
        ...prev,
        newFolderTitle:
          source === 'firefox' ? 'Imported from Firefox' : 'Imported from Chrome',
      }));
      setStep('browse');
    } catch (err: any) {
      setSourceError(err?.message || `Unable to read ${source} bookmarks.`);
    } finally {
      setLoadingSource(null);
    }
  };

  const handleHtmlFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setSourceError(null);
    setLoadingSource('html');
    try {
      const text = await file.text();
      const result = importFromHtmlBookmarks(text, file.name);
      setAdapterResult(result);
      setSelectedIds(new Set(getAllSourceIds(result.roots)));
      setDestination(prev => ({
        ...prev,
        newFolderTitle: `Imported (${file.name.replace(/\.(html|htm)$/i, '')})`,
      }));
      setStep('browse');
    } catch (err: any) {
      setSourceError(err?.message || 'Failed to parse bookmark HTML file.');
    } finally {
      setLoadingSource(null);
    }
  };

  const handleBackupFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBackupRestoreMsg(null);
    setPendingBackupRaw(null);
    setBackupRestorePwd('');
    try {
      setBackupRestoreBusy(true);
      const raw = await file.text();
      const info = inspectBackupFile(raw);
      if (info.isEncrypted) {
        setPendingBackupRaw(raw);
        setPendingBackupName(file.name);
        return;
      }
      const res = await importDatabaseBackup(raw, backupRestoreMode);
      setBackupRestoreMsg({
        type: 'success',
        text: `Restored ${res.foldersImported} folder(s) and ${res.linksImported} bookmark(s) (${backupRestoreMode}).`,
      });
    } catch (err: any) {
      setBackupRestoreMsg({
        type: 'error',
        text: err?.message || 'Failed to read backup file.',
      });
    } finally {
      setBackupRestoreBusy(false);
    }
  };

  const handleDecryptAndRestoreBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingBackupRaw) return;
    if (!backupRestorePwd) {
      setBackupRestoreMsg({
        type: 'error',
        text: 'Enter the password used to encrypt this backup.',
      });
      return;
    }

    try {
      setBackupRestoreBusy(true);
      setBackupRestoreMsg(null);
      const res = await importEncryptedDatabaseBackup(
        pendingBackupRaw,
        backupRestorePwd,
        backupRestoreMode
      );
      setPendingBackupRaw(null);
      setPendingBackupName('');
      setBackupRestorePwd('');
      setBackupRestoreMsg({
        type: 'success',
        text: `Decrypted & restored ${res.foldersImported} folder(s) and ${res.linksImported} bookmark(s) (${backupRestoreMode}).`,
      });
    } catch (err: any) {
      setBackupRestoreMsg({
        type: 'error',
        text: err?.message || 'Incorrect password or corrupted encrypted backup.',
      });
    } finally {
      setBackupRestoreBusy(false);
    }
  };

  const handleInlineUnlock = async () => {
    if (!lockingDestinationFolder || !inlineUnlockPassword.trim()) return;
    setUnlockingInline(true);
    setInlineUnlockError(null);
    const ok = await unlockFolder(lockingDestinationFolder.id, inlineUnlockPassword);
    setUnlockingInline(false);
    if (!ok) {
      setInlineUnlockError('Incorrect password for this private folder.');
    } else {
      setInlineUnlockPassword('');
    }
  };

  const destinationValidationError = (() => {
    if (lockingDestinationFolder) {
      return `Unlock private folder "${lockingDestinationFolder.title}" before importing into it.`;
    }
    if (destination.mode === 'new') {
      if (!destination.newFolderTitle.trim()) {
        return 'Enter a name for the new destination folder.';
      }
      if (destination.newFolderIsSecret) {
        if (destination.newFolderPassword.length < 4) {
          return 'Private folder password must be at least 4 characters.';
        }
        if (destination.newFolderPassword !== newFolderConfirmPassword) {
          return 'Private folder passwords do not match.';
        }
      }
    }
    return null;
  })();

  const handleGeneratePreview = async () => {
    if (!adapterResult || destinationValidationError) return;
    setBuildingPreview(true);
    try {
      const existingUrls = await getVaultNormalizedUrls();
      const summary = buildImportPreview({
        adapterResult,
        selectedIds,
        options,
        destinationPathLabel: destinationMetadata.label,
        destinationIsSecret: destinationMetadata.isSecret,
        existingNormalizedUrls: existingUrls,
      });
      setPreviewSummary(summary);
      setSafetyAcknowledged(true);
      setStep('preview');
    } finally {
      setBuildingPreview(false);
    }
  };

  const handleStartImport = async () => {
    if (!previewSummary) return;
    setStep('progress');
    setExecutionError(null);
    setExecutionResult(null);
    setProgress({
      phase: 'preparing',
      percent: 0,
      foldersImported: 0,
      totalFolders:
        previewSummary.plannedFolders.length + (destination.mode === 'new' ? 1 : 0),
      bookmarksImported: 0,
      totalBookmarks: previewSummary.plannedBookmarks.length,
      duplicatesSkipped: previewSummary.duplicatesSkippedCount,
      failedEntries: 0,
      currentLabel: 'Initializing independent storage import...',
    });

    try {
      const result = await executeBrowserBookmarkImport(
        previewSummary,
        destination,
        nextProgress => {
          setProgress(nextProgress);
        }
      );
      setExecutionResult(result);
    } catch (err: any) {
      setExecutionError(err?.message || 'Import failed unexpectedly.');
      setProgress(prev =>
        prev ? { ...prev, phase: 'error', currentLabel: err?.message || 'Error' } : null
      );
    }
  };

  const renderPreviewFolderNode = (node: ImportPreviewFolderNode, depth = 0) => (
    <div key={node.previewId} style={{ paddingLeft: `${depth * 16}px` }} className="py-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 min-w-0">
          <Folder className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
            {node.title}
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
          <span>
            {node.directBookmarkCount} link{node.directBookmarkCount === 1 ? '' : 's'}
          </span>
          {node.duplicateCount > 0 && (
            <span className="text-amber-600 dark:text-amber-400">
              · {node.duplicateCount} dup{node.duplicateCount === 1 ? '' : 's'}
            </span>
          )}
        </div>
      </div>
      {node.children.map(child => renderPreviewFolderNode(child, depth + 1))}
    </div>
  );

  const selectedDestinationFolderNode =
    destination.mode === 'existing' && destination.existingFolderId
      ? findNodeById(tree, destination.existingFolderId)
      : null;

  return (
    <div
      id="import-bookmarks-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 dark:bg-black/75 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={handleSafeClose}
    >
      <div
        id="import-bookmarks-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-bookmarks-title"
        className="w-full max-w-4xl rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl shadow-slate-900/15 dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-100 flex flex-col max-h-[90vh] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800/80 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg border bg-blue-50 border-blue-200 text-blue-600 dark:bg-blue-500/15 dark:border-blue-500/30 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="import-bookmarks-title"
                className="text-sm font-semibold text-slate-900 dark:text-white truncate"
              >
                Import Browser Bookmarks
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Read-only import into your independent extension vault — source bookmarks are never modified
              </p>
            </div>
          </div>

          <button
            id="close-import-modal-btn"
            type="button"
            disabled={isImportingActive}
            onClick={handleSafeClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors shrink-0"
            aria-label="Close import dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Stepper Bar */}
        <div className="px-6 py-2.5 border-b border-slate-200 bg-slate-50/80 dark:border-slate-800/80 dark:bg-slate-950/60 flex items-center gap-2 overflow-x-auto text-xs shrink-0">
          {STEP_LABELS.map((item, index) => {
            const stepIndex = STEP_LABELS.findIndex(s => s.id === step);
            const isCurrent = item.id === step;
            const isDone = index < stepIndex || (step === 'progress' && executionResult !== null);

            return (
              <React.Fragment key={item.id}>
                {index > 0 && (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600 shrink-0" />
                )}
                <span
                  className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap ${
                    isCurrent
                      ? 'bg-blue-600 text-white'
                      : isDone
                      ? 'text-emerald-700 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-500/15'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {item.label}
                </span>
              </React.Fragment>
            );
          })}
        </div>

        {/* Step Content Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-5 min-h-[360px]">
          {/* STEP 1: IMPORT SOURCE */}
          {step === 'source' && (
            <div className="space-y-5">
              {/* Permission & Safety Notice */}
              <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/70 dark:border-blue-500/30 dark:bg-blue-950/20 flex items-start gap-3 text-xs">
                <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <div className="space-y-1 text-slate-700 dark:text-slate-300">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    Explicit On-Demand Permission &amp; Safety Guarantee
                  </div>
                  <p className="leading-relaxed">
                    Normal bookmark management never touches native browser bookmarks. When you choose{' '}
                    <strong>Firefox</strong> or <strong>Chrome</strong> below, the extension requests the optional read-only{' '}
                    <code className="px-1 py-0.5 rounded bg-white dark:bg-slate-900 font-mono text-[11px] border border-slate-200 dark:border-slate-700">
                      bookmarks
                    </code>{' '}
                    permission solely to read your hierarchy. Your native bookmarks are never deleted, moved, or modified, and existing vault data is preserved.
                  </p>
                </div>
              </div>

              {/* Three Import Source Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Firefox Bookmarks */}
                <button
                  id="import-source-firefox-btn"
                  type="button"
                  disabled={loadingSource !== null}
                  onClick={() => handleLoadNativeSource('firefox')}
                  className="p-4 rounded-xl border border-slate-200 bg-white hover:border-orange-400 hover:bg-orange-50/40 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-orange-500/60 dark:hover:bg-orange-950/15 text-left transition-colors flex flex-col justify-between gap-4 disabled:opacity-60"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-lg border border-orange-200 bg-orange-50 text-orange-600 dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-400 flex items-center justify-center">
                        <FolderTree className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {firefoxAvailable ? 'API Ready' : 'Extension Only'}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Import Firefox Bookmarks
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Reads Bookmarks Toolbar, Menu, and Other Bookmarks directly via Firefox&apos;s read-only <code className="font-mono">browser.bookmarks</code> API.
                    </p>
                  </div>
                  <div className="text-xs font-semibold text-orange-700 dark:text-orange-400 flex items-center gap-1.5">
                    {loadingSource === 'firefox' ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Requesting access...</span>
                      </>
                    ) : (
                      <>
                        <span>Connect Firefox Bookmarks</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </div>
                </button>

                {/* 2. Chrome Bookmarks */}
                <button
                  id="import-source-chrome-btn"
                  type="button"
                  disabled={loadingSource !== null}
                  onClick={() => handleLoadNativeSource('chrome')}
                  className="p-4 rounded-xl border border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/40 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-emerald-500/60 dark:hover:bg-emerald-950/15 text-left transition-colors flex flex-col justify-between gap-4 disabled:opacity-60"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-400 flex items-center justify-center">
                        <FolderTree className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {chromeAvailable ? 'API Ready' : 'Extension Only'}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Import Chrome Bookmarks
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Reads Bookmarks Bar, Other Bookmarks, and Mobile Bookmarks via Chrome&apos;s optional read-only <code className="font-mono">chrome.bookmarks</code> API.
                    </p>
                  </div>
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    {loadingSource === 'chrome' ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Requesting access...</span>
                      </>
                    ) : (
                      <>
                        <span>Connect Chrome Bookmarks</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </div>
                </button>

                {/* 3. HTML Export File */}
                <button
                  id="import-source-html-btn"
                  type="button"
                  disabled={loadingSource !== null}
                  onClick={() => htmlFileInputRef.current?.click()}
                  className="p-4 rounded-xl border border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-blue-500/60 dark:hover:bg-blue-950/15 text-left transition-colors flex flex-col justify-between gap-4 disabled:opacity-60"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-lg border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-400 flex items-center justify-center">
                        <FileCode2 className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-medium text-blue-700 dark:text-blue-400">
                        Works Everywhere
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Import from HTML File
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Parses standard Netscape bookmark exports (<code className="font-mono">.html</code>) from Chrome, Firefox, Safari, or Edge, including tags &amp; descriptions.
                    </p>
                  </div>
                  <div className="text-xs font-semibold text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
                    {loadingSource === 'html' ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Parsing HTML file...</span>
                      </>
                    ) : (
                      <>
                        <span>Choose Bookmarks HTML File</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </div>
                </button>
              </div>

              <input
                ref={htmlFileInputRef}
                id="import-html-file-input"
                type="file"
                accept=".html,.htm,text/html"
                onChange={handleHtmlFileSelected}
                className="hidden"
              />

              {/* 4. Restore Extension JSON or Encrypted Backup (.json / .enc.json) */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/60 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-lg border border-violet-200 bg-violet-50 text-violet-600 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-400 flex items-center justify-center shrink-0">
                      <FileJson className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">
                        Restore JSON or Encrypted Vault Backup (.json / .enc.json)
                      </h3>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        Import exported JSON backups or password-protected AES-256-GCM backups with full IDs, tags, notes &amp; encrypted folders.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center gap-1 p-0.5 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                      <button
                        type="button"
                        onClick={() => setBackupRestoreMode('merge')}
                        className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                          backupRestoreMode === 'merge'
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Merge
                      </button>
                      <button
                        type="button"
                        onClick={() => setBackupRestoreMode('replace')}
                        className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                          backupRestoreMode === 'replace'
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Replace
                      </button>
                    </div>

                    <button
                      id="import-source-backup-btn"
                      type="button"
                      disabled={backupRestoreBusy}
                      onClick={() => backupFileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold disabled:opacity-50 transition-colors"
                    >
                      Choose Backup File...
                    </button>
                    <input
                      ref={backupFileInputRef}
                      id="import-backup-file-input"
                      type="file"
                      accept=".json,.enc.json,application/json"
                      onChange={handleBackupFileSelected}
                      className="hidden"
                    />
                  </div>
                </div>

                {pendingBackupRaw && (
                  <form
                    id="import-encrypted-backup-form"
                    onSubmit={handleDecryptAndRestoreBackup}
                    className="p-3 rounded-lg border border-violet-300 bg-white dark:border-violet-500/40 dark:bg-slate-900 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-violet-800 dark:text-violet-300 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Password required for {pendingBackupName}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingBackupRaw(null);
                          setBackupRestorePwd('');
                        }}
                        className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                      >
                        Cancel
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <input
                          id="import-encrypted-backup-pwd-input"
                          type={showBackupRestorePwd ? 'text' : 'password'}
                          value={backupRestorePwd}
                          onChange={e => setBackupRestorePwd(e.target.value)}
                          placeholder="Enter encrypted backup password..."
                          className="w-full pl-2.5 pr-8 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white focus:outline-none focus:border-violet-500"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => setShowBackupRestorePwd(!showBackupRestorePwd)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          {showBackupRestorePwd ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <button
                        id="import-encrypted-backup-submit-btn"
                        type="submit"
                        disabled={backupRestoreBusy}
                        className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold disabled:opacity-50 flex items-center gap-1 shrink-0"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Decrypt &amp; Restore</span>
                      </button>
                    </div>
                  </form>
                )}

                {backupRestoreMsg && (
                  <div
                    id="import-backup-restore-status"
                    className={`p-2.5 rounded-lg border flex items-center gap-2 text-[11px] ${
                      backupRestoreMsg.type === 'success'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-300'
                        : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300'
                    }`}
                  >
                    {backupRestoreMsg.type === 'success' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{backupRestoreMsg.text}</span>
                  </div>
                )}
              </div>

              {sourceError && (
                <div
                  id="import-source-error"
                  className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300 text-xs flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{sourceError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => htmlFileInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-md bg-white border border-rose-200 text-rose-800 hover:bg-rose-100 dark:bg-slate-900 dark:border-rose-500/40 dark:text-rose-200 font-medium whitespace-nowrap shrink-0"
                  >
                    Use HTML File Instead
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: NATIVE BOOKMARK FOLDER BROWSER */}
          {step === 'browse' && adapterResult && (
            <div className="flex flex-col space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    Source: {adapterResult.sourceLabel}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 ml-2 tabular-nums">
                    ({adapterResult.totalFolders} folders · {adapterResult.totalBookmarks} bookmarks available)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('source')}
                  className="text-blue-600 hover:underline dark:text-blue-400 font-medium"
                >
                  Change source
                </button>
              </div>

              <NativeFolderBrowser
                roots={adapterResult.roots}
                selectedIds={selectedIds}
                onChangeSelectedIds={setSelectedIds}
                unsupportedCount={adapterResult.unsupportedEntries.length}
              />
            </div>
          )}

          {/* STEP 3: DESTINATION & IMPORT OPTIONS */}
          {step === 'destination' && adapterResult && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
              {/* Left: Destination Folder in Independent Vault */}
              <div className="lg:col-span-6 space-y-3">
                <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Folder className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Destination in Independent Vault</span>
                </h3>

                {/* Destination Mode Segmented Tabs */}
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
                  <button
                    id="dest-mode-root-btn"
                    type="button"
                    onClick={() =>
                      setDestination(prev => ({ ...prev, mode: 'root' }))
                    }
                    className={`py-1.5 px-2 rounded-md font-medium transition-colors flex items-center justify-center gap-1 ${
                      destination.mode === 'root'
                        ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Root</span>
                  </button>
                  <button
                    id="dest-mode-existing-btn"
                    type="button"
                    onClick={() =>
                      setDestination(prev => ({ ...prev, mode: 'existing' }))
                    }
                    className={`py-1.5 px-2 rounded-md font-medium transition-colors flex items-center justify-center gap-1 ${
                      destination.mode === 'existing'
                        ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <Folder className="w-3.5 h-3.5" />
                    <span>Existing</span>
                  </button>
                  <button
                    id="dest-mode-new-btn"
                    type="button"
                    onClick={() =>
                      setDestination(prev => ({ ...prev, mode: 'new' }))
                    }
                    className={`py-1.5 px-2 rounded-md font-medium transition-colors flex items-center justify-center gap-1 ${
                      destination.mode === 'new'
                        ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>New Folder</span>
                  </button>
                </div>

                {destination.mode === 'root' && (
                  <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/60 space-y-1.5">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      Import directly into Top Level / Root Vault
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      Selected source folders will be added as root folders in your extension database (never touching browser bookmarks).
                    </p>
                  </div>
                )}

                {destination.mode === 'existing' && (
                  <div className="space-y-2.5">
                    <FolderSelector
                      tree={tree}
                      selectedFolderId={destination.existingFolderId}
                      onSelectFolder={id => {
                        setDestination(prev => ({ ...prev, existingFolderId: id }));
                        setInlineUnlockError(null);
                        setInlineUnlockPassword('');
                      }}
                      allowRootLevel={true}
                      searchable={true}
                      showSubfolderCount={true}
                    />
                    {selectedDestinationFolderNode?.isSecret && !lockingDestinationFolder && (
                      <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                        <LockOpen className="w-3.5 h-3.5" />
                        <span>
                          Unlocked private destination — imported entries will be encrypted with AES-256-GCM before saving.
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {destination.mode === 'new' && (
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/60 space-y-3">
                    <div className="space-y-1">
                      <label
                        htmlFor="import-new-folder-name"
                        className="font-medium text-slate-700 dark:text-slate-300 block"
                      >
                        New Destination Folder Name
                      </label>
                      <input
                        id="import-new-folder-name"
                        type="text"
                        value={destination.newFolderTitle}
                        onChange={e =>
                          setDestination(prev => ({
                            ...prev,
                            newFolderTitle: e.target.value,
                          }))
                        }
                        placeholder="e.g. Imported Chrome Bookmarks"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <span className="font-medium text-slate-700 dark:text-slate-300 block">
                        Parent Location
                      </span>
                      <FolderSelector
                        tree={tree}
                        selectedFolderId={destination.newFolderParentId}
                        onSelectFolder={id =>
                          setDestination(prev => ({ ...prev, newFolderParentId: id }))
                        }
                        allowRootLevel={true}
                        searchable={true}
                      />
                    </div>

                    <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                      <input
                        id="import-new-folder-secret-checkbox"
                        type="checkbox"
                        checked={destination.newFolderIsSecret}
                        onChange={e =>
                          setDestination(prev => ({
                            ...prev,
                            newFolderIsSecret: e.target.checked,
                          }))
                        }
                        className="mt-0.5 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                      />
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                          <span>Password-protect imported folder (AES-256-GCM)</span>
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                          Encrypts all imported subfolders and bookmarks before writing to storage.
                        </span>
                      </div>
                    </label>

                    {destination.newFolderIsSecret && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <input
                          id="import-new-folder-password"
                          type="password"
                          value={destination.newFolderPassword}
                          onChange={e =>
                            setDestination(prev => ({
                              ...prev,
                              newFolderPassword: e.target.value,
                            }))
                          }
                          placeholder="Folder password (min 4 chars)"
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <input
                          id="import-new-folder-confirm-password"
                          type="password"
                          value={newFolderConfirmPassword}
                          onChange={e => setNewFolderConfirmPassword(e.target.value)}
                          placeholder="Confirm password"
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Inline unlock prompt if target existing folder / parent is a locked private folder */}
                {lockingDestinationFolder && (
                  <div className="p-3.5 rounded-xl border border-violet-300 bg-violet-50/80 dark:border-violet-500/40 dark:bg-violet-950/25 space-y-2.5">
                    <div className="flex items-center gap-1.5 font-semibold text-violet-900 dark:text-violet-200">
                      <Lock className="w-3.5 h-3.5" />
                      <span>
                        Unlock Private Folder &ldquo;{lockingDestinationFolder.title}&rdquo;
                      </span>
                    </div>
                    <p className="text-[11px] text-violet-800 dark:text-violet-300">
                      Private folders must be unlocked before importing so incoming bookmarks are encrypted with its AES-256-GCM key.
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        id="import-inline-unlock-password"
                        type="password"
                        value={inlineUnlockPassword}
                        onChange={e => setInlineUnlockPassword(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleInlineUnlock();
                          }
                        }}
                        placeholder="Enter folder password"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-violet-300 bg-white text-slate-900 focus:outline-none focus:border-violet-500 dark:border-violet-500/40 dark:bg-slate-900 dark:text-white"
                      />
                      <button
                        id="import-inline-unlock-btn"
                        type="button"
                        disabled={unlockingInline || !inlineUnlockPassword.trim()}
                        onClick={handleInlineUnlock}
                        className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-semibold whitespace-nowrap shrink-0"
                      >
                        {unlockingInline ? 'Unlocking...' : 'Unlock'}
                      </button>
                    </div>
                    {inlineUnlockError && (
                      <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                        {inlineUnlockError}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Right: Import Options */}
              <div className="lg:col-span-6 space-y-3">
                <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <SlidersHorizontal className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <span>Import Options</span>
                </h3>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60 space-y-3">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={options.preserveFolderStructure}
                      onChange={e =>
                        setOptions(prev => ({
                          ...prev,
                          preserveFolderStructure: e.target.checked,
                        }))
                      }
                      className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <span className="font-medium text-slate-900 dark:text-white block">
                        Preserve nested folder structure
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Uncheck to flatten all selected bookmarks directly into the destination folder.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={options.preserveTitlesAndUrls}
                      onChange={e =>
                        setOptions(prev => ({
                          ...prev,
                          preserveTitlesAndUrls: e.target.checked,
                        }))
                      }
                      className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <span className="font-medium text-slate-900 dark:text-white block">
                        Preserve bookmark titles and URLs
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Uncheck to auto-generate clean domain/path titles from URLs.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={options.importDescriptions}
                      onChange={e =>
                        setOptions(prev => ({
                          ...prev,
                          importDescriptions: e.target.checked,
                        }))
                      }
                      className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <span className="font-medium text-slate-900 dark:text-white block">
                        Import descriptions when available
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Saves HTML &lt;DD&gt; notes into each bookmark&apos;s personal note field.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={options.importTags}
                      onChange={e =>
                        setOptions(prev => ({ ...prev, importTags: e.target.checked }))
                      }
                      className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <span className="font-medium text-slate-900 dark:text-white block">
                        Import available tags when supported
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Imports TAGS metadata from browser HTML exports as vault #tags.
                      </span>
                    </div>
                  </label>

                  <div className="h-px bg-slate-200 dark:bg-slate-800" />

                  {/* Duplicate URL Detection */}
                  <div className="space-y-2">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        id="import-detect-duplicates-checkbox"
                        type="checkbox"
                        checked={options.detectDuplicates}
                        onChange={e =>
                          setOptions(prev => ({
                            ...prev,
                            detectDuplicates: e.target.checked,
                          }))
                        }
                        className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <div>
                        <span className="font-medium text-slate-900 dark:text-white block">
                          Detect duplicate URLs
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          Compares against accessible vault bookmarks and within the import batch.
                        </span>
                      </div>
                    </label>

                    {options.detectDuplicates && (
                      <div className="pl-6 flex items-center gap-1 p-1 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                        <button
                          id="import-duplicates-skip-btn"
                          type="button"
                          onClick={() =>
                            setOptions(prev => ({ ...prev, duplicateHandling: 'skip' }))
                          }
                          className={`flex-1 py-1 px-2 rounded text-[11px] font-medium transition-colors ${
                            options.duplicateHandling === 'skip'
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          Skip Duplicates
                        </button>
                        <button
                          id="import-duplicates-allow-btn"
                          type="button"
                          onClick={() =>
                            setOptions(prev => ({ ...prev, duplicateHandling: 'allow' }))
                          }
                          className={`flex-1 py-1 px-2 rounded text-[11px] font-medium transition-colors ${
                            options.duplicateHandling === 'allow'
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          Allow Importing Duplicates
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="h-px bg-slate-200 dark:bg-slate-800" />

                  {/* Folder Naming & Optional Custom Destination Wrapper */}
                  <div className="space-y-2.5">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={options.preserveFolderNames}
                        onChange={e =>
                          setOptions(prev => ({
                            ...prev,
                            preserveFolderNames: e.target.checked,
                          }))
                        }
                        className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <div>
                        <span className="font-medium text-slate-900 dark:text-white block">
                          Preserve original folder names
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          Uncheck to apply a custom naming pattern to imported folders.
                        </span>
                      </div>
                    </label>

                    {!options.preserveFolderNames && (
                      <div className="pl-6 space-y-1">
                        <label
                          htmlFor="import-custom-folder-template"
                          className="text-[11px] font-medium text-slate-700 dark:text-slate-300 block"
                        >
                          Custom folder name template (use <code className="font-mono">{'{name}'}</code>)
                        </label>
                        <input
                          id="import-custom-folder-template"
                          type="text"
                          value={options.customFolderNameTemplate}
                          onChange={e =>
                            setOptions(prev => ({
                              ...prev,
                              customFolderNameTemplate: e.target.value,
                            }))
                          }
                          placeholder="Imported · {name}"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </div>
                    )}

                    <div className="space-y-1">
                      <label
                        htmlFor="import-custom-wrapper-name"
                        className="text-[11px] font-medium text-slate-700 dark:text-slate-300 block"
                      >
                        Optional custom container folder name (leave blank to place directly)
                      </label>
                      <input
                        id="import-custom-wrapper-name"
                        type="text"
                        value={options.customWrapperFolderName}
                        onChange={e =>
                          setOptions(prev => ({
                            ...prev,
                            customWrapperFolderName: e.target.value,
                          }))
                        }
                        placeholder="e.g. Archive 2026 (optional)"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: IMPORT PREVIEW */}
          {step === 'preview' && previewSummary && (
            <div className="space-y-4 text-xs">
              {/* 5 Preview Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Folders</div>
                  <div className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                    {previewSummary.totalFoldersToCreate +
                      (destination.mode === 'new' ? 1 : 0)}
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Bookmarks</div>
                  <div className="text-lg font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                    {previewSummary.bookmarksToImportCount}
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Nested Folders
                  </div>
                  <div className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                    {previewSummary.nestedFoldersCount}
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Duplicate URLs
                  </div>
                  <div className="text-lg font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                    {previewSummary.duplicateUrlsCount}
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Unsupported
                  </div>
                  <div className="text-lg font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                    {previewSummary.unsupportedEntriesCount}
                  </div>
                </div>
              </div>

              {/* Destination & Encryption Summary */}
              <div className="p-3 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/50 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {previewSummary.destinationIsSecret ? (
                    <Lock className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                  ) : (
                    <Folder className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  )}
                  <span className="text-slate-500 dark:text-slate-400">Destination:</span>
                  <strong className="text-slate-900 dark:text-white truncate">
                    {previewSummary.destinationPathLabel}
                  </strong>
                </div>
                {previewSummary.destinationIsSecret && (
                  <span className="text-[11px] font-medium text-violet-700 dark:text-violet-300">
                    Encrypted with AES-256-GCM before storage
                  </span>
                )}
              </div>

              {/* Preview Folder Hierarchy */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Folder Structure to Be Created</span>
                  </span>
                  {previewSummary.duplicatesSkippedCount > 0 && (
                    <span className="text-[11px] text-amber-700 dark:text-amber-400 tabular-nums">
                      {previewSummary.duplicatesSkippedCount} duplicate URL
                      {previewSummary.duplicatesSkippedCount === 1 ? '' : 's'} will be skipped
                    </span>
                  )}
                </div>

                <div
                  id="import-preview-tree"
                  className="max-h-56 overflow-y-auto custom-scrollbar rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60 p-3"
                >
                  {previewSummary.previewTree.length === 0 ? (
                    <p className="text-center py-6 text-slate-500 dark:text-slate-400">
                      All selected bookmarks were skipped as duplicates or no folders/bookmarks remain to import.
                    </p>
                  ) : (
                    previewSummary.previewTree.map(node => renderPreviewFolderNode(node, 0))
                  )}
                </div>
              </div>

              {/* Unsupported Entries Details (if any) */}
              {previewSummary.unsupportedEntriesCount > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 dark:border-amber-500/30 dark:bg-amber-950/20 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-amber-800 dark:text-amber-300 flex items-center gap-1.5 tabular-nums">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>
                        {previewSummary.unsupportedEntriesCount} unsupported entr
                        {previewSummary.unsupportedEntriesCount === 1 ? 'y' : 'ies'} will not be imported
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowUnsupportedDetails(v => !v)}
                      className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 hover:underline"
                    >
                      {showUnsupportedDetails ? 'Hide details' : 'View details'}
                    </button>
                  </div>
                  {showUnsupportedDetails && (
                    <div className="max-h-28 overflow-y-auto custom-scrollbar space-y-1 text-[11px] text-amber-900 dark:text-amber-200 pt-1 border-t border-amber-200/70 dark:border-amber-500/20">
                      {previewSummary.unsupportedEntries.slice(0, 50).map(entry => (
                        <div key={entry.sourceId} className="flex justify-between gap-2">
                          <span className="truncate font-medium">
                            {entry.path} / {entry.title}
                          </span>
                          <span className="opacity-80 shrink-0">{entry.reason}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Safety Confirmation */}
              <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/50 cursor-pointer">
                <input
                  id="import-safety-confirm-checkbox"
                  type="checkbox"
                  checked={safetyAcknowledged}
                  onChange={e => setSafetyAcknowledged(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  Confirm additive import into the extension&apos;s independent storage. Source browser bookmarks will never be deleted, moved, or modified, and existing vault data will not be overwritten.
                </span>
              </label>
            </div>
          )}

          {/* STEP 5: IMPORT PROGRESS & COMPLETION SUMMARY */}
          {step === 'progress' && (
            <div className="space-y-5 py-2 text-xs">
              {progress && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                      {progress.phase === 'completed' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      ) : progress.phase === 'error' ? (
                        <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                      ) : (
                        <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
                      )}
                      <span>
                        {progress.phase === 'completed'
                          ? 'Import Complete'
                          : progress.phase === 'error'
                          ? 'Import Failed'
                          : progress.currentLabel || 'Importing...'}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {progress.percent}%
                    </span>
                  </div>

                  {/* Progress Track */}
                  <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-150 ${
                        progress.phase === 'completed'
                          ? 'bg-emerald-600 dark:bg-emerald-500'
                          : progress.phase === 'error'
                          ? 'bg-rose-600'
                          : 'bg-blue-600 dark:bg-blue-500'
                      }`}
                      style={{ width: `${progress.percent}%` }}
                    />
                  </div>

                  {/* Live Counters */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Folders Imported
                      </div>
                      <div className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                        {progress.foldersImported} / {progress.totalFolders}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Bookmarks Imported
                      </div>
                      <div className="text-base font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                        {progress.bookmarksImported} / {progress.totalBookmarks}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Duplicates Skipped
                      </div>
                      <div className="text-base font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                        {progress.duplicatesSkipped}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Failed Entries
                      </div>
                      <div className="text-base font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {progress.failedEntries}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {executionError && (
                <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-semibold">Unable to complete import</div>
                    <p>{executionError}</p>
                  </div>
                </div>
              )}

              {executionResult && (
                <div
                  id="import-completion-summary"
                  className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-950/20 space-y-2.5"
                >
                  <div className="flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Import Summary</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    Successfully converted and saved{' '}
                    <strong>{executionResult.foldersImported}</strong> folder
                    {executionResult.foldersImported === 1 ? '' : 's'} and{' '}
                    <strong>{executionResult.bookmarksImported}</strong> bookmark
                    {executionResult.bookmarksImported === 1 ? '' : 's'} into{' '}
                    <strong>{executionResult.destinationPathLabel}</strong> with brand-new internal vault IDs.
                    {executionResult.destinationIsSecret &&
                      ' All imported contents were encrypted with AES-256-GCM before storage.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                    <Info className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                    <span>
                      Your native browser bookmarks remain untouched in read-only isolation.
                    </span>
                  </div>

                  {executionResult.failedEntries.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-emerald-200/70 dark:border-emerald-500/20 space-y-1 max-h-28 overflow-y-auto custom-scrollbar">
                      <div className="font-semibold text-rose-700 dark:text-rose-400">
                        Failed entries ({executionResult.failedEntries.length}):
                      </div>
                      {executionResult.failedEntries.map((item, idx) => (
                        <div key={idx} className="text-[11px] text-rose-700 dark:text-rose-300">
                          • {item.title}: {item.reason}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50/80 dark:border-slate-800/80 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {step === 'browse' && (
              <span>
                {selectedCounts.folders} folder{selectedCounts.folders === 1 ? '' : 's'} ·{' '}
                {selectedCounts.bookmarks} bookmark{selectedCounts.bookmarks === 1 ? '' : 's'} selected
              </span>
            )}
            {step === 'destination' && destinationValidationError && (
              <span className="text-rose-600 dark:text-rose-400 font-medium">
                {destinationValidationError}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step === 'source' && (
              <button
                type="button"
                onClick={handleSafeClose}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
            )}

            {step === 'browse' && (
              <>
                <button
                  type="button"
                  onClick={() => setStep('source')}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  id="import-step-browse-next-btn"
                  type="button"
                  disabled={selectedCounts.folders === 0 && selectedCounts.bookmarks === 0}
                  onClick={() => setStep('destination')}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 disabled:opacity-45 text-white transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>Choose Destination &amp; Options</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {step === 'destination' && (
              <>
                <button
                  type="button"
                  onClick={() => setStep('browse')}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  id="import-step-dest-next-btn"
                  type="button"
                  disabled={Boolean(destinationValidationError) || buildingPreview}
                  onClick={handleGeneratePreview}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 disabled:opacity-45 text-white transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {buildingPreview ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Preparing Preview...</span>
                    </>
                  ) : (
                    <>
                      <span>Preview Import</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </>
            )}

            {step === 'preview' && previewSummary && (
              <>
                <button
                  type="button"
                  onClick={() => setStep('destination')}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  id="import-start-commit-btn"
                  type="button"
                  disabled={
                    !safetyAcknowledged ||
                    (previewSummary.bookmarksToImportCount === 0 &&
                      previewSummary.totalFoldersToCreate === 0 &&
                      destination.mode !== 'new')
                  }
                  onClick={handleStartImport}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 disabled:opacity-45 text-white transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    Start Import ({previewSummary.bookmarksToImportCount} Bookmark
                    {previewSummary.bookmarksToImportCount === 1 ? '' : 's'})
                  </span>
                </button>
              </>
            )}

            {step === 'progress' && (
              <>
                {executionError && (
                  <button
                    type="button"
                    onClick={() => setStep('destination')}
                    className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    Back to Options
                  </button>
                )}
                {executionResult?.destinationFolderId && (
                  <button
                    id="import-open-dest-btn"
                    type="button"
                    onClick={() => {
                      setSelectedFolderId(executionResult.destinationFolderId);
                      closeImportModal();
                    }}
                    className="px-4 py-2 text-xs font-medium rounded-lg border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-600/20 dark:text-blue-300 dark:hover:bg-blue-600/30 transition-colors whitespace-nowrap shrink-0"
                  >
                    Open Destination Folder
                  </button>
                )}
                <button
                  id="import-done-btn"
                  type="button"
                  disabled={isImportingActive}
                  onClick={handleSafeClose}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-45 text-white transition-colors whitespace-nowrap shrink-0"
                >
                  {isImportingActive ? 'Importing...' : 'Done'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
