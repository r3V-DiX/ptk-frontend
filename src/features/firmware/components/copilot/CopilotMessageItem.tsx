'use client';

import React from 'react';
import {
  Bot,
  User,
  Copy,
  Check,
  Zap,
  ChevronRight,
} from 'lucide-react';
import type { FirmwareCopilotMessage } from '../../types';

interface CopilotMessageItemProps {
  message: FirmwareCopilotMessage;
  copiedId: string | null;
  onCopyText: (text: string, id: string) => void;
  onSelectChip: (chip: string) => void;
}

export function CopilotMessageItem({
  message: msg,
  copiedId,
  onCopyText,
  onSelectChip,
}: CopilotMessageItemProps) {
  const isUser = msg.role === 'user';

  return (
    <div className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="size-8 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
          <Bot size={16} />
        </div>
      )}

      <div
        className={`max-w-[88%] rounded-2xl p-4 space-y-2 text-xs shadow-md ${
          isUser
            ? 'bg-indigo-600 text-white font-medium shadow-indigo-600/20'
            : 'bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)]'
        }`}
      >
        {/* Message Meta & Copy Header */}
        <div className="flex items-center justify-between gap-2 text-[10px] opacity-80 pb-1 border-b border-white/10 dark:border-slate-700/40">
          <span className="font-mono">{msg.timestamp}</span>

          {!isUser && (
            <div className="flex items-center gap-2">
              {msg.model_used && (
                <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                  {msg.model_used}
                </span>
              )}
              <button
                type="button"
                onClick={() => onCopyText(msg.content, msg.id)}
                className="hover:opacity-100 transition-opacity cursor-pointer inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                {copiedId === msg.id ? (
                  <Check size={11} className="text-emerald-400" />
                ) : (
                  <Copy size={11} />
                )}
              </button>
            </div>
          )}
        </div>

        {/* Message Text Content */}
        <div className="leading-relaxed whitespace-pre-wrap font-sans text-xs">
          {msg.content}
        </div>

        {/* Related Findings Links */}
        {msg.related_findings && msg.related_findings.length > 0 && (
          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1">
            <span className="text-[10px] font-mono font-bold uppercase text-[var(--text-muted)]">
              Referenced Findings &amp; Binaries:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {msg.related_findings.map((f, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded text-[10px] font-mono bg-[var(--bg-card)] border border-[var(--border-default)] text-indigo-400"
                >
                  {f}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Suggested Followups Chips */}
        {msg.suggested_followups && msg.suggested_followups.length > 0 && (
          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
            <span className="text-[10px] font-mono font-bold uppercase text-[var(--text-muted)] flex items-center gap-1">
              <Zap size={11} className="text-amber-400" />
              <span>Suggested Follow-ups:</span>
            </span>
            <div className="flex flex-col gap-1">
              {msg.suggested_followups.map((chip, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onSelectChip(chip)}
                  className="text-left text-[11px] font-medium px-3 py-2 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] hover:border-indigo-500/40 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer flex items-center justify-between gap-2"
                >
                  <span>{chip}</span>
                  <ChevronRight size={13} className="text-[var(--text-muted)] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {isUser && (
        <div className="size-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
          <User size={16} />
        </div>
      )}
    </div>
  );
}
