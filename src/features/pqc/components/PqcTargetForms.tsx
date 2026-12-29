'use client';
// Path: src/features/pqc/components/PqcTargetForms.tsx
// Tabbed target creation & cert/ZIP upload forms for a PQC project.

import React, { useState } from 'react';
import { Globe, GitBranch, FileArchive, KeyRound, CheckCircle2, Upload, Play } from 'lucide-react';
import {
  useCreateEndpointTarget,
  useCreateGitTarget,
  useSubmitCertificateScan,
  useTriggerPqcScan,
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
  const triggerScan = useTriggerPqcScan(projectId);

  const isTargetBusy =
    createEndpoint.isPending || createGit.isPending || uploadZip.isPending || triggerScan.isPending;

  const submitTarget = async (
    createFn: () => Promise<{ id: string; label: string }>,
    resetFn: () => void,
    fallbackErr: string,
    savedLabel: string,
    runScan: boolean,
  ) => {
    setFeedback(null);
    let target: { id: string; label: string };
    try {
      target = await createFn();
      resetFn();
    } catch (err) {
      setFeedback({ kind: 'error', text: extractApiError(err, fallbackErr) });
      return;
    }

    if (!runScan) {
      setFeedback({ kind: 'success', text: `${savedLabel} "${target.label}" added.` });
      return;
    }

    try {
      const scan = await triggerScan.mutateAsync(target.id);
      setFeedback({
        kind: 'success',
        text: `${savedLabel} "${target.label}" added and scan queued (${scan.id.slice(0, 8)}).`,
      });
      onScanStarted?.(scan.id);
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: `${savedLabel} "${target.label}" saved, but scan failed to start: ${extractApiError(err, 'Unable to trigger scan.')}`,
      });
    }
  };

  const handleEndpointAction = async (runScan: boolean) => {
    if (!epHost.trim()) {
      setFeedback({ kind: 'error', text: 'Hostname or URL is required.' });
      return;
    }
    await submitTarget(
      () =>
        createEndpoint.mutateAsync({
          label: epLabel.trim() || epHost.trim(),
          endpoint: epHost.trim(),
          port: epPort,
        }),
      () => {
        setEpLabel('');
        setEpHost('');
      },
      'Failed to add endpoint target.',
      'Endpoint target',
      runScan,
    );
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

  const handleGitAction = async (runScan: boolean) => {
    if (!gitUrl.trim()) {
      setFeedback({ kind: 'error', text: 'Repository URL is required.' });
      return;
    }
    await submitTarget(
      () =>
        createGit.mutateAsync({
          label: gitLabel.trim() || gitUrl.trim().split('/').pop() || 'Repository',
          repo_url: gitUrl.trim(),
          branch: gitBranch.trim() || 'main',
          provider: gitProvider,
          token: gitToken || undefined,
        }),
      () => {
        setGitLabel('');
        setGitUrl('');
        setGitToken('');
        setBranches([]);
      },
      'Failed to add Git target.',
      'Repository target',
      runScan,
    );
  };

  const handleZipAction = async (runScan: boolean) => {
    if (!zipFile) {
      setFeedback({ kind: 'error', text: 'Please select a ZIP archive first.' });
      return;
    }
    await submitTarget(
      () => uploadZip.mutateAsync(zipFile),
      () => setZipFile(null),
      'Failed to upload ZIP archive.',
      'ZIP archive',
      runScan,
    );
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

  const tabs: { key: TabKey; label: string; description: string; icon: React.ComponentType<{ size?: number }> }[] = [
    {
      key: 'endpoint',
      label: 'Website / Server (TLS)',
      description: "Checks your live website or API's HTTPS encryption for quantum-vulnerable algorithms.",
      icon: Globe,
    },
    {
      key: 'git',
      label: 'Code Repository (Git)',
      description: 'Scans source code and dependencies in a GitHub or GitLab repository for weak cryptography.',
      icon: GitBranch,
    },
    {
      key: 'zip',
      label: 'Code Archive (ZIP)',
      description: 'Scans an uploaded source code or build archive (.zip) for vulnerable cryptographic usage.',
      icon: FileArchive,
    },
    {
      key: 'cert',
      label: 'Certificate File',
      description: 'Inspects an X.509 certificate or keystore file (.pem, .crt, .p12, .jks) for quantum-safe keys.',
      icon: KeyRound,
    },
  ];
  const activeTabInfo = tabs.find((t) => t.key === tab);

  return (
    <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] p-5 shadow-2xs">
      <div className="flex flex-wrap items-center gap-2 pb-4 mb-3 border-b border-[var(--border-subtle)]">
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

      {activeTabInfo && (
        <p className="text-xs text-[var(--text-muted)] mb-4 mt-0">{activeTabInfo.description}</p>
      )}

      {feedback && (
        <div
          className={`mb-4 px-3 py-2 rounded-lg border text-xs flex items-center gap-2 ${
            feedback.kind === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400'
          }`}
        >
          {feedback.kind === 'success' && <CheckCircle2 size={14} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {tab === 'endpoint' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleEndpointAction(true);
          }}
          className="flex flex-col gap-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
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
            <div className="sm:col-span-6">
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
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Port</label>
              <input
                type="number"
                value={epPort}
                onChange={(e) => setEpPort(Number(e.target.value) || 443)}
                className="w-full h-9 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={isTargetBusy}
              onClick={() => void handleEndpointAction(false)}
              className="h-9 px-3.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
            >
              {createEndpoint.isPending ? 'Saving...' : 'Save Target Only'}
            </button>
            <button
              type="submit"
              disabled={isTargetBusy}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              <Play size={12} className="fill-current" />
              <span>{isTargetBusy ? 'Starting Scan...' : 'Add & Run Scan'}</span>
            </button>
          </div>
        </form>
      )}

      {tab === 'git' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleGitAction(true);
          }}
          className="flex flex-col gap-3"
        >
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
            <div className="sm:col-span-6">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Label (optional)</label>
              <input
                type="text"
                value={gitLabel}
                onChange={(e) => setGitLabel(e.target.value)}
                placeholder="Crypto Service Repo"
                className="w-full h-9 px-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
              />
            </div>
            <div className="sm:col-span-6">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Access Token (optional for private repos)</label>
              <input
                type="password"
                value={gitToken}
                onChange={(e) => setGitToken(e.target.value)}
                placeholder="ghp_... / glpat-..."
                className="w-full h-9 px-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)]"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={isTargetBusy}
              onClick={() => void handleGitAction(false)}
              className="h-9 px-3.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
            >
              {createGit.isPending ? 'Saving...' : 'Save Target Only'}
            </button>
            <button
              type="submit"
              disabled={isTargetBusy}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              <Play size={12} className="fill-current" />
              <span>{isTargetBusy ? 'Starting Scan...' : 'Add & Run Scan'}</span>
            </button>
          </div>
        </form>
      )}

      {tab === 'zip' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleZipAction(true);
          }}
          className="flex flex-col gap-3"
        >
          <div className="w-full">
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
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={!zipFile || isTargetBusy}
              onClick={() => void handleZipAction(false)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
            >
              <Upload size={13} />
              <span>{uploadZip.isPending ? 'Uploading...' : 'Save Target Only'}</span>
            </button>
            <button
              type="submit"
              disabled={!zipFile || isTargetBusy}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              <Play size={12} className="fill-current" />
              <span>{isTargetBusy ? 'Starting Scan...' : 'Add & Run Scan'}</span>
            </button>
          </div>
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
