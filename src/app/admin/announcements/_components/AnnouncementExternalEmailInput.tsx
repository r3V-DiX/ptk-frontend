'use client';

import React, { useRef, useState } from 'react';
import { MailPlus, Upload, X, AlertCircle, ShieldCheck } from 'lucide-react';

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const EXTRACT_EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const MAX_EXTERNAL_EMAILS = 250;

interface AnnouncementExternalEmailInputProps {
  emails: string[];
  onChangeEmails: (emails: string[]) => void;
}

export function AnnouncementExternalEmailInput({
  emails,
  onChangeEmails,
}: AnnouncementExternalEmailInputProps) {
  const [draft, setDraft] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'info'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addRawTokens = (raw: string) => {
    const tokens = raw
      .split(/[\s,;]+/)
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    if (tokens.length === 0) return;

    const existing = new Set(emails.map((e) => e.toLowerCase()));
    const added: string[] = [];
    let invalidCount = 0;
    let dupCount = 0;
    let capHit = false;

    for (const token of tokens) {
      if (!EMAIL_RE.test(token) || token.length > 320) {
        invalidCount += 1;
        continue;
      }
      if (existing.has(token)) {
        dupCount += 1;
        continue;
      }
      if (existing.size >= MAX_EXTERNAL_EMAILS) {
        capHit = true;
        break;
      }
      existing.add(token);
      added.push(token);
    }

    if (added.length > 0) {
      onChangeEmails([...emails, ...added]);
    }

    const notes: string[] = [];
    if (added.length > 0) notes.push(`Added ${added.length}`);
    if (dupCount > 0) notes.push(`${dupCount} duplicate skipped`);
    if (invalidCount > 0) notes.push(`${invalidCount} invalid skipped`);
    if (capHit) notes.push(`limit of ${MAX_EXTERNAL_EMAILS} reached`);

    if (notes.length > 0) {
      setFeedback({
        type: invalidCount > 0 || capHit ? 'error' : 'info',
        text: notes.join(' · '),
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',' || e.key === ';') {
      e.preventDefault();
      if (draft.trim()) {
        addRawTokens(draft);
        setDraft('');
      }
    } else if (e.key === 'Backspace' && !draft && emails.length > 0) {
      onChangeEmails(emails.slice(0, -1));
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (/[\s,;\n]/.test(pasted)) {
      e.preventDefault();
      addRawTokens(pasted);
      setDraft('');
    }
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      const matches = content.match(EXTRACT_EMAIL_RE) ?? [];
      if (matches.length === 0) {
        setFeedback({ type: 'error', text: 'No valid email addresses found in the uploaded file.' });
      } else {
        addRawTokens(matches.join(','));
      }
    } catch {
      setFeedback({ type: 'error', text: 'Could not read the uploaded file.' });
    } finally {
      e.target.value = '';
    }
  };

  const handleRemove = (email: string) => {
    onChangeEmails(emails.filter((e) => e !== email));
  };

  return (
    <div
      className="space-y-2.5 p-3.5 rounded-xl border"
      style={{
        backgroundColor: 'var(--ann-surface-soft)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MailPlus
            size={15}
            style={{ color: 'var(--accent-text)' }}
            aria-hidden="true"
          />
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            External Email Recipients
          </span>
          <span
            className="px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums border"
            style={{
              fontFamily: 'var(--font-mono)',
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-default)',
              color: 'var(--text-secondary)',
            }}
          >
            {emails.length} / {MAX_EXTERNAL_EMAILS}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt,text/csv,text/plain"
            onChange={handleCsvUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] transition-all cursor-pointer"
          >
            <Upload size={12} aria-hidden="true" />
            <span>Import CSV</span>
          </button>
          {emails.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onChangeEmails([]);
                setFeedback(null);
              }}
              className="px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--sev-critical-bg)',
                borderColor: 'var(--sev-critical-border)',
                color: 'var(--sev-critical-text)',
              }}
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Input + Add Button */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          aria-label="External email addresses"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onBlur={() => {
            if (draft.trim()) {
              addRawTokens(draft);
              setDraft('');
            }
          }}
          placeholder="Paste emails separated by commas, spaces, or new lines…"
          className="flex-1 h-9 px-3 rounded-lg text-[13px] bg-[var(--bg-input)] border border-[var(--border-default)] hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--accent-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all"
        />
        <button
          type="button"
          onClick={() => {
            if (draft.trim()) {
              addRawTokens(draft);
              setDraft('');
            }
          }}
          disabled={!draft.trim()}
          className="h-9 px-3.5 rounded-lg text-xs font-semibold active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] transition-all cursor-pointer"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--text-inverse)',
          }}
        >
          Add
        </button>
      </div>

      {/* Inline Feedback */}
      {feedback && (
        <div
          className="flex items-center gap-1.5 text-[11px] font-medium"
          style={{
            color:
              feedback.type === 'error'
                ? 'var(--sev-medium-text)'
                : 'var(--text-secondary)',
          }}
        >
          <AlertCircle size={12} className="shrink-0" aria-hidden="true" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Email Chips */}
      {emails.length > 0 && (
        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)]">
          {emails.map((email) => (
            <span
              key={email}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)]"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              <span className="max-w-[220px] truncate">{email}</span>
              <button
                type="button"
                aria-label={`Remove ${email}`}
                onClick={() => handleRemove(email)}
                className="text-[var(--text-muted)] hover:text-[var(--sev-critical-text)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] rounded transition-colors cursor-pointer"
              >
                <X size={12} aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Deliverability & Compliance Note */}
      <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
        <ShieldCheck
          size={13}
          className="shrink-0"
          style={{ color: 'var(--status-success)' }}
          aria-hidden="true"
        />
        <span>
          One-click unsubscribe included · Suppressed addresses skipped
        </span>
      </div>
    </div>
  );
}
