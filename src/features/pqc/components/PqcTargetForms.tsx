'use client';
// Path: src/features/pqc/components/PqcTargetForms.tsx
// Tabbed target creation & cert/ZIP upload forms for a PQC project.

import React, { useState } from 'react';
import { Globe, GitBranch, FileArchive, KeyRound, CheckCircle2, Upload } from 'lucide-react';
import {
  useCreateEndpointTarget,
  useCreateGitTarget,
  useSubmitCertificateScan,
  useUploadZipTarget,
  useValidateGitRepo,
} from '../hooks';
import { extractApiError } from '@/lib/utils/api-error';

type TabKey = 'endpoint' | 'git' | 'zip' | 'cert';

interface PqcTargetFormsProps {
  projectId: string;
  onScanStarted?: (scanId: string) => void;
}

export function PqcTargetForms({ projectId, onScanStarted }: PqcTargetFormsProps) {
  const [tab, setTab] = useState<TabKey>('endpoint');
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  // Endpoint state
  const [epLabel, setEpLabel] = useState('');
  const [epHost, setEpHost] = useState('');
  const [epPort, setEpPort] = useState(443);

  // Git state
  const [gitProvider, setGitProvider] = useState<'github' | 'gitlab'>('github');
  const [gitLabel, setGitLabel] = useState('');
  const [gitUrl, setGitUrl] = useState('');
  const [gitBranch, setGitBranch] = useState('main');
  const [gitToken, setGitToken] = useState('');
  const [branches, setBranches] = useState<string[]>([]);

  // File state
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [certFile, setCertFile] = useState<File | null>(null);
  const [keystorePassword, setKeystorePassword] = useState('');

  const createEndpoint = useCreateEndpointTarget(projectId);
  const createGit = useCreateGitTarget(projectId);
  const validateGit = useValidateGitRepo();
  const uploadZip = useUploadZipTarget(projectId);
  const submitCert = useSubmitCertificateScan(projectId);

  const handleEndpointSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const target = await createEndpoint.mutateAsync({
        label: epLabel.trim() || epHost.trim(),
        endpoint: epHost.trim(),
        port: epPort,
      });
      setEpLabel('');
      setEpHost('');
      setFeedback({ kind: 'success', text: `Endpoint target "${target.label}" added.` });
    } catch (err) {
      setFeedback({ kind: 'error', text: extractApiError(err, 'Failed to add endpoint target.') });
    }
  };

  const handleValidateGit = async () => {
    setFeedback(null);
    try {
      const res = await validateGit.mutateAsync({
        provider: gitProvider,
        repo_url: gitUrl.trim(),
        token: gitToken || undefined,
      });
      if (res.valid) {
        setBranches(res.branches);
        if (res.default_branch) setGitBranch(res.default_branch);
        setFeedback({ kind: 'success', text: `Repository reachable (${res.branches.length} branches).` });
      } else {
        setFeedback({ kind: 'error', text: 'Repository could not be validated. Check URL or token.' });
      }
    } catch (err) {
      setFeedback({ kind: 'error', text: extractApiError(err, 'Git validation failed.') });
    }
  };

  const handleGitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const target = await createGit.mutateAsync({
        label: gitLabel.trim() || gitUrl.trim().split('/').pop() || 'Repository',
        repo_url: gitUrl.trim(),
        branch: gitBranch.trim() || 'main',
        provider: gitProvider,
        token: gitToken || undefined,
      });
      setGitLabel('');
      setGitUrl('');
      setGitToken('');
      setBranches([]);
      setFeedback({ kind: 'success', text: `Repository target "${target.label}" added.` });
    } catch (err) {
      setFeedback({ kind: 'error', text: extractApiError(err, 'Failed to add Git target.') });
    }
  };

  const handleZipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zipFile) return;
    setFeedback(null);
    try {
      const target = await uploadZip.mutateAsync(zipFile);
      setZipFile(null);
      setFeedback({ kind: 'success', text: `ZIP archive "${target.label}" uploaded as target.` });
    } catch (err) {
      setFeedback({ kind: 'error', text: extractApiError(err, 'Failed to upload ZIP archive.') });
    }
  };

  const handleCertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certFile) return;
    setFeedback(null);
    try {
      const scan = await submitCert.mutateAsync({
        file: certFile,
        keystorePassword: keystorePassword || undefined,
      });
      setCertFile(null);
      setKeystorePassword('');
      setFeedback({ kind: 'success', text: `Certificate scan queued (${scan.id.slice(0, 8)}).` });
      onScanStarted?.(scan.id);
    } catch (err) {
      setFeedback({ kind: 'error', text: extractApiError(err, 'Failed to submit certificate scan.') });
    }
  };

  const tabs: { key: TabKey; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
    { key: 'endpoint', label: 'URL / TLS Endpoint', icon: Globe },
    { key: 'git', label: 'Git Repository', icon: GitBranch },
    { key: 'zip', label: 'ZIP Archive', icon: FileArchive },
    { key: 'cert', label: 'Cert / Keystore Scan', icon: KeyRound },
  ];

  return (
    <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] p-5 shadow-2xs">
      <div className="flex flex-wrap items-center gap-2 pb-4 mb-4 border-b border-[var(--border-subtle)]">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setTab(key);
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              tab === key
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            <Icon size={13} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {feedback && (
        <div
          className={`mb-4 px-3 py-2 rounded-lg border text-xs flex items-center gap-2 ${
            feedback.kind === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
          }`}
        >
          {feedback.kind === 'success' && <CheckCircle2 size={14} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {tab === 'endpoint' && (
        <form onSubmit={handleEndpointSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Label</label>
            <input
              type="text"
              value={epLabel}
              onChange={(e) => setEpLabel(e.target.value)}
              placeholder="Production API Gateway"
              className="w-full h-9 px-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Hostname or URL</label>
            <input
              type="text"
              value={epHost}
              onChange={(e) => setEpHost(e.target.value)}
              placeholder="api.example.com"
              className="w-full h-9 px-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
              required
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Port</label>
            <input
              type="number"
              value={epPort}
              onChange={(e) => setEpPort(Number(e.target.value) || 443)}
              className="w-full h-9 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={createEndpoint.isPending}
              className="w-full h-9 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              {createEndpoint.isPending ? 'Adding...' : 'Add Endpoint'}
            </button>
          </div>
        </form>
      )}

      {tab === 'git' && (
        <form onSubmit={handleGitSubmit} className="flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Provider</label>
              <select
                value={gitProvider}
                onChange={(e) => setGitProvider(e.target.value as 'github' | 'gitlab')}
                className="w-full h-9 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
              >
                <option value="github">GitHub</option>
                <option value="gitlab">GitLab</option>
              </select>
            </div>
            <div className="sm:col-span-5">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Repository URL</label>
              <input
                type="url"
                value={gitUrl}
                onChange={(e) => setGitUrl(e.target.value)}
                placeholder="https://github.com/org/repo"
                className="w-full h-9 px-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
                required
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Branch</label>
              {branches.length > 0 ? (
                <select
                  value={gitBranch}
                  onChange={(e) => setGitBranch(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
                >
                  {branches.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={gitBranch}
                  onChange={(e) => setGitBranch(e.target.value)}
                  placeholder="main"
                  className="w-full h-9 px-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
                />
              )}
            </div>
            <div className="sm:col-span-2 flex items-end">
              <button
                type="button"
                onClick={handleValidateGit}
                disabled={!gitUrl.trim() || validateGit.isPending}
                className="w-full h-9 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
              >
                {validateGit.isPending ? 'Checking...' : 'Validate'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Label (optional)</label>
              <input
                type="text"
                value={gitLabel}
                onChange={(e) => setGitLabel(e.target.value)}
                placeholder="Crypto Service Repo"
                className="w-full h-9 px-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
              />
            </div>
            <div className="sm:col-span-5">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Access Token (optional for private repos)</label>
              <input
                type="password"
                value={gitToken}
                onChange={(e) => setGitToken(e.target.value)}
                placeholder="ghp_... / glpat-..."
                className="w-full h-9 px-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={createGit.isPending}
                className="w-full h-9 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                {createGit.isPending ? 'Adding...' : 'Add Repo'}
              </button>
            </div>
          </div>
        </form>
      )}

      {tab === 'zip' && (
        <form onSubmit={handleZipSubmit} className="flex flex-col sm:flex-row items-start sm:items-end gap-3">
          <div className="flex-1 w-full">
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Source Code / Artifact ZIP Archive
            </label>
            <input
              type="file"
              accept=".zip,application/zip"
              onChange={(e) => setZipFile(e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[var(--border-default)] file:text-xs file:font-semibold file:bg-[var(--bg-elevated)] file:text-[var(--text-primary)] hover:file:bg-[var(--bg-hover)] cursor-pointer"
              required
            />
          </div>
          <button
            type="submit"
            disabled={!zipFile || uploadZip.isPending}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            <Upload size={13} />
            <span>{uploadZip.isPending ? 'Uploading...' : 'Upload ZIP Target'}</span>
          </button>
        </form>
      )}

      {tab === 'cert' && (
        <form onSubmit={handleCertSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-6">
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Certificate or Keystore (.pem, .crt, .der, .p12, .pfx, .jks)
            </label>
            <input
              type="file"
              accept=".pem,.crt,.cer,.der,.p12,.pfx,.jks"
              onChange={(e) => setCertFile(e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[var(--border-default)] file:text-xs file:font-semibold file:bg-[var(--bg-elevated)] file:text-[var(--text-primary)] hover:file:bg-[var(--bg-hover)] cursor-pointer"
              required
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Keystore Password (optional)
            </label>
            <input
              type="password"
              value={keystorePassword}
              onChange={(e) => setKeystorePassword(e.target.value)}
              placeholder="Required for encrypted .p12 / .jks"
              className="w-full h-9 px-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={!certFile || submitCert.isPending}
              className="w-full h-9 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              {submitCert.isPending ? 'Scanning...' : 'Scan Cert'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
