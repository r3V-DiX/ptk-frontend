'use client';

import React from 'react';
import Link from 'next/link';
import { Target, Clock, Wrench, Bell, AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { getTool } from '@/lib/config/tools';
import { describeLocal } from '../CronPreview';


interface Props {
  target: string;
  targetMode?: 'single' | 'bulk';
  targetCount?: number;
  label: string;
  activeCron: string;
  selectedTools: string[];
  recipientEmails?: string;
  setRecipientEmails?: (v: string) => void;
  notifyComplete: boolean;
  setNotifyComplete: (v: boolean) => void;
  notifyFail: boolean;
  setNotifyFail: (v: boolean) => void;
  submitError: string | null;
  isEdit: boolean;
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      style={{
        position: 'relative', width: 36, height: 20, borderRadius: 10, flexShrink: 0,
        backgroundColor: value ? 'var(--accent-primary)' : 'var(--bg-elevated)',
        border: `1px solid ${value ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
        cursor: 'pointer', transition: 'all var(--transition-fast)',
      }}
    >
      <span style={{
        position: 'absolute', top: 2,
        left: value ? 17 : 2,
        width: 14, height: 14, borderRadius: '50%',
        backgroundColor: value ? 'var(--text-inverse)' : 'var(--text-muted)',
        transition: 'left var(--transition-fast)',
      }} />
    </button>
  );
}

export default function ScheduleReviewStep({
  target, targetMode, targetCount, label, activeCron, selectedTools,
  recipientEmails, setRecipientEmails,
  notifyComplete, setNotifyComplete, notifyFail, setNotifyFail,
  submitError, isEdit,
}: Props) {
  const { isPlatformAdmin } = useAuth();
  const cronDescription = activeCron ? describeLocal(activeCron) : '—';


  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      {/* Left — notifications */}
      <div style={{
        flex: 1, padding: '28px 32px', overflowY: 'auto',
        borderRight: '1px solid var(--border-default)',
      }}>
        <h2 style={{
          fontFamily: 'var(--font-sans)', fontSize: 20, fontWeight: 600,
          color: 'var(--text-primary)', marginBottom: 6,
        }}>
          {isEdit ? 'Save changes' : 'Review & Activate'}
        </h2>
        <p style={{
          fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)',
          lineHeight: 1.6, marginBottom: 28,
        }}>
          Configure notifications, then {isEdit ? 'save' : 'activate'} your schedule.
        </p>

        <p style={{
          fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600,
          textTransform: 'uppercase', letterSpacing: '0.06em',
          color: 'var(--text-muted)', marginBottom: 12,
        }}>
          Email notifications
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 440 }}>
          {[
            { key: 'c', label: 'On completion', desc: 'Notified when each scan finishes', value: notifyComplete, onChange: setNotifyComplete },
            { key: 'f', label: 'On failure', desc: 'Alerted if a scan errors or times out', value: notifyFail, onChange: setNotifyFail },
          ].map(row => (
            <div
              key={row.key}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                gap: 16, padding: '12px 14px', borderRadius: 'var(--radius-sm)',
                border: `1px solid ${row.value ? 'var(--accent-border)' : 'var(--border-default)'}`,
                backgroundColor: row.value ? 'var(--accent-subtle)' : 'var(--bg-card)',
                transition: 'all var(--transition-fast)',
              }}
            >
              <div>
                <p style={{
                  fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 500,
                  color: 'var(--text-primary)', marginBottom: 2,
                }}>
                  {row.label}
                </p>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                  {row.desc}
                </p>
              </div>
              <Toggle value={row.value} onChange={row.onChange} />
            </div>
          ))}
        </div>

        {setRecipientEmails && (
          <div style={{ marginTop: 20, maxWidth: 440 }}>
            <p style={{
              fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600,
              textTransform: 'uppercase', letterSpacing: '0.06em',
              color: 'var(--text-muted)', marginBottom: 8,
            }}>
              Additional Report Recipients (Email / CC)
            </p>
            <input
              type="text"
              value={recipientEmails || ''}
              onChange={(e) => setRecipientEmails(e.target.value)}
              placeholder="e.g. security-team@company.com, ciso@company.com"
              style={{
                width: '100%', boxSizing: 'border-box', padding: '10px 14px',
                borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)',
                backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)',
                fontFamily: 'var(--font-mono)', fontSize: 12, outline: 'none',
              }}
            />
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', marginTop: 5, lineHeight: 1.4 }}>
              Enter email addresses separated by commas. Each will receive the automated scan completion report.
            </p>
          </div>
        )}

        {submitError && (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
            marginTop: 20, padding: '10px 14px', borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--danger-border)', backgroundColor: 'var(--status-error-bg)',
            maxWidth: 440,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertCircle size={14} color="var(--danger)" style={{ flexShrink: 0 }} />
              <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--danger)', lineHeight: 1.4 }}>
                {submitError}
              </span>
            </div>
            {!isPlatformAdmin && (submitError.toLowerCase().includes('quota') || submitError.toLowerCase().includes('limit') || submitError.toLowerCase().includes('upgrade')) && (
              <Link
                href="/dashboard/billing"
                style={{
                  flexShrink: 0, padding: '4px 10px', borderRadius: 'var(--radius-xs)',
                  backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)',
                  fontSize: 11, fontWeight: 700, textDecoration: 'none',
                }}
              >
                Upgrade
              </Link>
            )}

          </div>
        )}
      </div>

      {/* Right — summary card */}
      <div style={{
        width: 320, flexShrink: 0, display: 'flex', flexDirection: 'column',
        backgroundColor: 'var(--bg-card)', overflowY: 'auto',
      }}>
        <div style={{
          padding: '16px 20px', borderBottom: '1px solid var(--border-default)', flexShrink: 0,
        }}>
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600,
            textTransform: 'uppercase', letterSpacing: '0.06em',
            color: 'var(--text-muted)', marginBottom: 2,
          }}>
            Summary
          </p>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
            Review before {isEdit ? 'saving' : 'activating'}
          </p>
        </div>

        <div style={{ flex: 1, padding: '8px 0' }}>
          {[
            {
              icon: Target,
              label: targetMode === 'bulk' ? 'Targets (Bulk)' : 'Target',
              val: targetMode === 'bulk' ? `${targetCount || 0} targets` : (target || '—'),
              mono: targetMode !== 'bulk',
            },
            { icon: Clock, label: 'Schedule', val: cronDescription, mono: false },
            { icon: Wrench, label: 'Tools', val: selectedTools.length > 0 ? `${selectedTools.length} selected` : '—', mono: false },
            { icon: Bell, label: 'Notify', val: [notifyComplete && 'Complete', notifyFail && 'Failure'].filter(Boolean).join(', ') || 'Off', mono: false },
          ].map((row, i) => {
            const Icon = row.icon;
            return (
              <div key={row.label} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '12px 20px',
                borderBottom: i < 3 ? '1px solid var(--border-subtle)' : 'none',
              }}>
                <Icon size={14} color="var(--text-muted)" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{
                    fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)',
                    marginBottom: 2,
                  }}>
                    {row.label}
                  </p>
                  <p style={{
                    fontFamily: row.mono ? 'var(--font-mono)' : 'var(--font-sans)',
                    fontSize: 13, fontWeight: 500,
                    color: row.val === '—' ? 'var(--text-muted)' : 'var(--text-primary)',
                    margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {row.val}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Tool roster */}
        {selectedTools.length > 0 && (
          <div style={{ padding: '14px 20px', borderTop: '1px solid var(--border-default)', flexShrink: 0 }}>
            <p style={{
              fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600,
              textTransform: 'uppercase', letterSpacing: '0.06em',
              color: 'var(--text-muted)', marginBottom: 8,
            }}>
              Tools
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {selectedTools.map(id => {
                const t = getTool(id);
                return t ? (
                  <span key={id} style={{
                    fontFamily: 'var(--font-mono)', fontSize: 11, padding: '3px 8px',
                    borderRadius: 'var(--radius-xs)',
                    border: '1px solid var(--border-default)',
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-secondary)',
                  }}>
                    {t.label}
                  </span>
                ) : null;
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
