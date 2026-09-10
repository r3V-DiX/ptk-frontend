'use client';
// src/features/reports/components/ShareReportModal.tsx
// Share Report Modal: Generate short, professional links with expiration and PIN protection.

import React, { useState, useEffect } from 'react';
import {
  Share2,
  Copy,
  Check,
  Lock,
  Clock,
  Trash2,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';
import {
  createReportShareLink,
  getScanReportShares,
  revokeReportShareLink,
  type ReportShareItem,
} from '../services/reports.service';

interface ShareReportModalProps {
  isOpen: boolean;
  scanId: string;
  onClose: () => void;
}

export function ShareReportModal({ isOpen, scanId, onClose }: ShareReportModalProps) {
  const [format, setFormat] = useState<'html' | 'pdf'>('html');
  const [expiresInDays, setExpiresInDays] = useState<number>(7);
  const [password, setPassword] = useState('');
  const [generating, setGenerating] = useState(false);
  const [loadingShares, setLoadingShares] = useState(false);
  const [shares, setShares] = useState<ReportShareItem[]>([]);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [newlyCreatedUrl, setNewlyCreatedUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    loadShares();
  }, [isOpen, scanId]);

  const loadShares = async () => {
    setLoadingShares(true);
    try {
      const items = await getScanReportShares(scanId);
      setShares(items);
    } catch {
      // Non-blocking
    } finally {
      setLoadingShares(false);
    }
  };

  const handleCreate = async () => {
    setGenerating(true);
    setErrorMessage(null);
    setNewlyCreatedUrl(null);
    try {
      const res = await createReportShareLink(scanId, {
        format,
        expiresInDays: expiresInDays === -1 ? undefined : expiresInDays,
        password: password.trim() || undefined,
      });
      setNewlyCreatedUrl(res.short_url);
      setPassword('');
      await loadShares();
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.detail || err?.message || 'Failed to generate share link');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = (url: string, token: string) => {
    navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const handleRevoke = async (token: string) => {
    try {
      await revokeReportShareLink(token);
      await loadShares();
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.detail || err?.message || 'Failed to revoke link');
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '540px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-md, 8px)',
          boxShadow: 'var(--shadow-xl)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '90vh',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--bg-subtle)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: '6px',
                backgroundColor: 'var(--accent-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent-primary)',
              }}
            >
              <Share2 size={16} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
                Share Report via Short Link
              </h3>
              <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)' }}>
                Share clean, branded links with clients or stakeholders.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              border: 'none',
              background: 'transparent',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: 4,
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {errorMessage && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 14px',
                backgroundColor: 'var(--sev-critical-bg, rgba(239,68,68,0.1))',
                border: '1px solid var(--sev-critical-border, rgba(239,68,68,0.2))',
                borderRadius: '6px',
                color: 'var(--sev-critical-text, #ef4444)',
                fontSize: 12,
              }}
            >
              <AlertCircle size={14} />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Newly Generated URL Banner */}
          {newlyCreatedUrl && (
            <div
              style={{
                padding: '14px',
                backgroundColor: 'var(--accent-subtle)',
                border: '1px solid var(--accent-border)',
                borderRadius: '6px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-primary)' }}>
                  Link Ready to Share:
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Expires in {expiresInDays === -1 ? 'Never' : `${expiresInDays} days`}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  readOnly
                  value={newlyCreatedUrl}
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    fontSize: 12,
                    fontFamily: 'monospace',
                    borderRadius: '4px',
                    border: '1px solid var(--border-default)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  onClick={() => handleCopy(newlyCreatedUrl, 'new')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 14px',
                    backgroundColor: 'var(--accent-primary)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '4px',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {copiedToken === 'new' ? <Check size={14} /> : <Copy size={14} />}
                  {copiedToken === 'new' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          )}

          {/* Configuration Form */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {/* Format selection */}
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                  Report Format
                </label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'html' | 'pdf')}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-default)',
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-primary)',
                    fontSize: 12,
                  }}
                >
                  <option value="html">HTML (Interactive Web Report)</option>
                  <option value="pdf">PDF (Print & Executive Document)</option>
                </select>
              </div>

              {/* Expiration selection */}
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                  Link Expiration
                </label>
                <select
                  value={expiresInDays}
                  onChange={(e) => setExpiresInDays(Number(e.target.value))}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-default)',
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-primary)',
                    fontSize: 12,
                  }}
                >
                  <option value={1}>1 Day (24 Hours)</option>
                  <option value={7}>7 Days</option>
                  <option value={30}>30 Days</option>
                  <option value={-1}>Never (Indefinite)</option>
                </select>
              </div>
            </div>

            {/* Optional Password Protection */}
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                <Lock size={12} />
                <span>Password Protection (Optional PIN)</span>
              </label>
              <input
                type="text"
                placeholder="Leave blank for public access or enter access PIN"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-default)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                  fontSize: 12,
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Submit Button */}
            <button
              onClick={handleCreate}
              disabled={generating}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '10px 16px',
                backgroundColor: 'var(--accent-primary)',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                fontSize: 13,
                fontWeight: 600,
                cursor: generating ? 'not-allowed' : 'pointer',
                opacity: generating ? 0.7 : 1,
                marginTop: 4,
              }}
            >
              {generating ? <Loader2 size={16} className="animate-spin" /> : <Share2 size={16} />}
              <span>{generating ? 'Generating Short Link...' : 'Create Short Share Link'}</span>
            </button>
          </div>

          {/* Existing Share Links List */}
          <div style={{ marginTop: 10 }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
              Active Share Links ({shares.filter((s) => s.is_active).length})
            </h4>

            {loadingShares ? (
              <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                <Loader2 size={18} className="animate-spin" style={{ margin: '0 auto' }} />
              </div>
            ) : shares.length === 0 ? (
              <div
                style={{
                  padding: '16px',
                  textAlign: 'center',
                  fontSize: 12,
                  color: 'var(--text-muted)',
                  border: '1px dashed var(--border-default)',
                  borderRadius: '6px',
                }}
              >
                No share links generated yet for this scan.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {shares.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: '10px 12px',
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      opacity: item.is_active ? 1 : 0.5,
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, maxWidth: '340px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'monospace' }}>
                          /r/{item.token}
                        </span>
                        <span
                          style={{
                            fontSize: 10,
                            padding: '1px 6px',
                            borderRadius: '10px',
                            backgroundColor: 'var(--bg-surface)',
                            border: '1px solid var(--border-default)',
                            textTransform: 'uppercase',
                            color: 'var(--text-muted)',
                          }}
                        >
                          {item.format}
                        </span>
                        {item.is_password_protected && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 10, color: 'var(--accent-primary)' }}>
                            <Lock size={10} /> PIN
                          </span>
                        )}
                        {!item.is_active && (
                          <span style={{ fontSize: 10, color: 'var(--sev-high-text)' }}>Revoked</span>
                        )}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', display: 'flex', gap: 10 }}>
                        <span>Views: {item.views_count}</span>
                        {item.expires_at ? (
                          <span>Expires: {new Date(item.expires_at).toLocaleDateString()}</span>
                        ) : (
                          <span>Expires: Never</span>
                        )}
                      </div>
                    </div>

                    {item.is_active && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <button
                          onClick={() => handleCopy(item.short_url, item.token)}
                          title="Copy Link"
                          style={{
                            padding: '6px 8px',
                            border: '1px solid var(--border-default)',
                            borderRadius: '4px',
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                          }}
                        >
                          {copiedToken === item.token ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                        <button
                          onClick={() => handleRevoke(item.token)}
                          title="Revoke Link"
                          style={{
                            padding: '6px 8px',
                            border: '1px solid var(--sev-critical-border, #fca5a5)',
                            borderRadius: '4px',
                            backgroundColor: 'transparent',
                            color: 'var(--sev-critical-text, #ef4444)',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
