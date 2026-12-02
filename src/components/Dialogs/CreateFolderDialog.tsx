import React, { useState, useEffect } from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { FolderType } from '../../types/bookmark';
import { FolderSelector } from '../FolderSelector/FolderSelector';
import { findNodeById } from '../../utils/treeUtils';
import {
  FolderPlus,
  X,
  Bookmark,
  Layers,
  Folder,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react';

export const CreateFolderDialog: React.FC = () => {
  const {
    isCreateFolderOpen,
    closeCreateFolderDialog,
    tree,
    createFolderParentId,
    createFolderInsertAfterId,
    createFolder,
  } = useBookmarks();

  const [folderName, setFolderName] = useState('');
  const [folderType, setFolderType] = useState<FolderType>('normal');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [parentFolderId, setParentFolderId] = useState<string | null>(null);
  const [placeAfterBookmark, setPlaceAfterBookmark] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const afterNode = createFolderInsertAfterId ? findNodeById(tree, createFolderInsertAfterId) : null;
  const isRootTarget = parentFolderId === null;
  const isSecret = folderType === 'secret';

  const passwordsMismatch =
    isSecret && confirmPassword.length > 0 && password !== confirmPassword;
  const secretInvalid =
    isSecret && (!password.trim() || password !== confirmPassword);

  useEffect(() => {
    if (isCreateFolderOpen) {
      setFolderName('');
      setFolderType('normal');
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setParentFolderId(createFolderParentId !== undefined ? createFolderParentId : null);
      setPlaceAfterBookmark(true);
    }
  }, [isCreateFolderOpen, createFolderParentId, createFolderInsertAfterId]);

  if (!isCreateFolderOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderName.trim() || secretInvalid) return;

    setSubmitting(true);
    const insertAfter =
      placeAfterBookmark && parentFolderId === (afterNode?.parentId ?? null)
        ? createFolderInsertAfterId
        : null;

    const result = await createFolder(
      parentFolderId,
      folderName.trim(),
      insertAfter,
      undefined,
      isSecret ? { isSecret: true, password } : undefined
    );
    setSubmitting(false);

    if (result) {
      closeCreateFolderDialog();
    }
  };

  return (
    <div
      id="create-folder-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 dark:bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={closeCreateFolderDialog}
    >
      <div
        id="create-folder-dialog"
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl shadow-slate-900/15 dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-blue-950/20 dark:text-slate-100 p-6"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800/80 mb-4">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-lg border flex items-center justify-center ${
                isSecret
                  ? 'bg-violet-50 border-violet-200 text-violet-600 dark:bg-violet-500/15 dark:border-violet-500/30 dark:text-violet-400'
                  : 'bg-sky-50 border-sky-200 text-sky-600 dark:bg-cyan-500/15 dark:border-cyan-500/30 dark:text-cyan-400'
              }`}
            >
              {isSecret ? (
                <Lock className="w-4 h-4" />
              ) : isRootTarget && !afterNode ? (
                <Layers className="w-4 h-4" />
              ) : (
                <FolderPlus className="w-4 h-4" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                {afterNode
                  ? 'Add Folder After Bookmark'
                  : isSecret
                  ? isRootTarget
                    ? 'New Secret Root Folder'
                    : 'New Secret Folder'
                  : isRootTarget
                  ? 'New Root Folder'
                  : 'New Subfolder'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isSecret
                  ? 'Protected with a password — contents stay hidden until unlocked'
                  : afterNode
                  ? `Insert folder directly after "${afterNode.title}"`
                  : isRootTarget
                  ? 'Create a top-level root bookmark folder'
                  : 'Create a nested folder in your tree'}
              </p>
            </div>
          </div>
          <button
            id="close-create-folder-btn"
            type="button"
            onClick={closeCreateFolderDialog}
            className="p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {afterNode && (
            <div className="p-2.5 rounded-lg border border-sky-200 bg-sky-50 dark:border-cyan-500/30 dark:bg-cyan-950/40 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Bookmark className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400 shrink-0" />
                <span className="text-slate-700 dark:text-slate-300 truncate">
                  Placing after{' '}
                  <strong className="text-slate-950 dark:text-white font-medium">
                    &ldquo;{afterNode.title}&rdquo;
                  </strong>
                </span>
              </div>
              <label className="flex items-center gap-1.5 cursor-pointer shrink-0 text-[11px] text-sky-700 dark:text-cyan-300 select-none">
                <input
                  type="checkbox"
                  id="toggle-place-after-bookmark"
                  checked={placeAfterBookmark}
                  onChange={e => setPlaceAfterBookmark(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 dark:bg-slate-900 text-blue-600 focus:ring-0"
                />
                <span>Keep order</span>
              </label>
            </div>
          )}

          {/* Folder Type Selector: Normal vs Secret */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Folder Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                id="folder-type-normal-btn"
                type="button"
                onClick={() => setFolderType('normal')}
                className={`flex items-start gap-2 p-2.5 rounded-lg border text-left transition-all ${
                  !isSecret
                    ? 'border-blue-500 bg-blue-50 text-blue-900 ring-1 ring-blue-500/30 dark:bg-blue-600/20 dark:text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <Folder
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    !isSecret ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold">Normal</div>
                  <div className="text-[10px] opacity-75">Openly accessible</div>
                </div>
              </button>

              <button
                id="folder-type-secret-btn"
                type="button"
                onClick={() => setFolderType('secret')}
                className={`flex items-start gap-2 p-2.5 rounded-lg border text-left transition-all ${
                  isSecret
                    ? 'border-violet-500 bg-violet-50 text-violet-900 ring-1 ring-violet-500/30 dark:bg-violet-600/20 dark:text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <Lock
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    isSecret ? 'text-violet-600 dark:text-violet-400' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold">Secret</div>
                  <div className="text-[10px] opacity-75">Password required</div>
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Folder Name <span className="text-rose-500 dark:text-rose-400">*</span>
            </label>
            <input
              id="folder-name-input"
              type="text"
              required
              placeholder={
                isSecret
                  ? 'e.g. Private Vault, Banking, Confidential'
                  : isRootTarget
                  ? 'e.g. Work, Personal, Reading List'
                  : 'e.g. Tutorials, Design, Archive'
              }
              value={folderName}
              onChange={e => setFolderName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-800 dark:bg-slate-950/80 dark:text-white dark:placeholder-slate-500 dark:focus:bg-slate-950 transition-colors"
              autoFocus
            />
          </div>

          {/* Required Password Fields for Secret Folder */}
          {isSecret && (
            <div className="p-3 rounded-lg border border-violet-200 bg-violet-50/70 dark:border-violet-500/30 dark:bg-violet-950/20 space-y-3 animate-in fade-in duration-150">
              <div>
                <label
                  htmlFor="secret-folder-password-input"
                  className="block text-xs font-medium text-violet-950 dark:text-violet-200 mb-1"
                >
                  Folder Password <span className="text-rose-500 dark:text-rose-400">*</span>
                </label>
                <div className="relative">
                  <input
                    id="secret-folder-password-input"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter a password to lock this folder"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full pl-3 pr-9 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 dark:border-slate-800 dark:bg-slate-950/80 dark:text-white dark:placeholder-slate-500 transition-colors"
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
              </div>

              <div>
                <label
                  htmlFor="secret-folder-confirm-password-input"
                  className="block text-xs font-medium text-violet-950 dark:text-violet-200 mb-1"
                >
                  Confirm Password <span className="text-rose-500 dark:text-rose-400">*</span>
                </label>
                <input
                  id="secret-folder-confirm-password-input"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  className={`w-full px-3 py-2 text-xs rounded-lg border bg-white text-slate-900 placeholder-slate-400 dark:bg-slate-950/80 dark:text-white dark:placeholder-slate-500 focus:outline-none focus:ring-1 transition-colors ${
                    passwordsMismatch
                      ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                      : 'border-slate-300 focus:border-violet-500 focus:ring-violet-500 dark:border-slate-800'
                  }`}
                />
                {passwordsMismatch && (
                  <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>Passwords do not match</span>
                  </p>
                )}
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Placement Location
              </label>
              <button
                type="button"
                onClick={() => setParentFolderId(isRootTarget ? (tree[0]?.id || null) : null)}
                className={`text-[11px] px-2 py-0.5 rounded transition-all font-medium flex items-center gap-1 ${
                  isRootTarget
                    ? 'bg-sky-50 text-sky-700 border border-sky-300 dark:bg-cyan-500/20 dark:text-cyan-400 dark:border-cyan-500/30'
                    : 'text-slate-500 hover:text-sky-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-cyan-400 dark:hover:bg-slate-800'
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>{isRootTarget ? 'Root Folder (Active)' : 'Make Root Folder'}</span>
              </button>
            </div>
            <FolderSelector
              tree={tree}
              selectedFolderId={parentFolderId}
              onSelectFolder={setParentFolderId}
              allowRootLevel={true}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800/80">
            <button
              id="cancel-create-folder-btn"
              type="button"
              onClick={closeCreateFolderDialog}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              id="submit-create-folder-btn"
              type="submit"
              disabled={submitting || !folderName.trim() || secretInvalid}
              className={`px-4 py-2 text-xs font-medium rounded-lg disabled:opacity-50 text-white transition-colors shadow-xs flex items-center gap-1.5 ${
                isSecret
                  ? 'bg-violet-600 hover:bg-violet-700 dark:hover:bg-violet-500'
                  : 'bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500'
              }`}
            >
              {isSecret && <Lock className="w-3.5 h-3.5" />}
              <span>
                {submitting
                  ? 'Creating...'
                  : isSecret
                  ? isRootTarget
                    ? 'Create Secret Root Folder'
                    : 'Create Secret Folder'
                  : isRootTarget
                  ? 'Create Root Folder'
                  : 'Create Folder'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
