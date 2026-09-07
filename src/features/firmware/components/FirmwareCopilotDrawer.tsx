'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Sparkles,
  Send,
  Bot,
  User,
  RotateCcw,
  Copy,
  Check,
  Zap,
  Terminal,
  Cpu,
  ShieldAlert,
  ChevronRight,
  MessageSquareCode,
  Loader2,
} from 'lucide-react';
import { firmwareService } from '../services/firmware.service';
import type { FirmwareAudit, FirmwareCopilotMessage } from '../types';

interface FirmwareCopilotDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  audit: FirmwareAudit;
  initialPrompt?: string;
}

const DEFAULT_PROMPT_CHIPS = [
  'How to mitigate unhardened MIPS/ARM binaries?',
  'How can I patch the discovered shadow password hashes?',
  'Generate toolchain compiler hardening flags for OpenWrt',
  'Explain the risk of hardcoded cryptographic keys',
  'What are the most critical CVEs detected in the SBOM?',
];

export function FirmwareCopilotDrawer({
  isOpen,
  onClose,
  audit,
  initialPrompt,
}: FirmwareCopilotDrawerProps) {
  const [messages, setMessages] = useState<FirmwareCopilotMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Keyboard navigation (ESC to close) and body scroll lock
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  // Initialize greeting and handle initial prompt
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const vendor = audit.asset?.vendor || 'Device';
      const model = audit.asset?.device_model || 'Firmware';
      const arch = audit.asset?.architecture || 'Embedded';

      setMessages([
        {
          id: 'msg-welcome',
          role: 'assistant',
          content: `Hello! I am your **Firmware Security Copilot** powered by Claude Bedrock.\n\nI have indexed the audit results for **${vendor} ${model}** (${arch}, Risk Score: \`${audit.risk_score}/100\`, **${audit.total_findings}** findings, **${audit.total_cves}** CVEs).\n\nAsk me anything about binary mitigations (PIE/NX/Canaries), rootfs configuration hardening, password hashes, or decompilation guidance!`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          model_used: 'Claude Bedrock Assistant',
          suggested_followups: [
            'Which binaries are vulnerable to buffer overflows?',
            'Provide compiler hardening flags',
            'How to fix /etc/shadow password hashes?',
          ],
        },
      ]);
    }
  }, [isOpen, audit, messages.length]);

  // Handle external initial prompt if provided
  useEffect(() => {
    if (isOpen && initialPrompt && initialPrompt.trim()) {
      handleSendMessage(initialPrompt.trim());
    }
  }, [isOpen, initialPrompt]);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputValue).trim();
    if (!query || loading) return;

    const userMessage: FirmwareCopilotMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setLoading(true);

    try {
      // Build conversation history format
      const history = messages.slice(-6).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await firmwareService.askCopilot(audit.id, query, history);

      const assistantMessage: FirmwareCopilotMessage = {
        id: `asst-${Date.now()}`,
        role: 'assistant',
        content: res.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model_used: res.model_used,
        related_findings: res.related_findings,
        suggested_followups: res.suggested_followups,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      const errorMessage: FirmwareCopilotMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `**Error querying AI Copilot**: ${
          err?.response?.data?.detail || err?.message || 'Unable to connect to Claude Bedrock intelligence.'
        }\n\nPlease verify AWS Bedrock credentials or try asking again.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model_used: 'System Error',
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleResetChat = () => {
    setMessages([]);
  };

  if (!isOpen || !mounted) return null;

  const drawerContent = (
    <div
      role="presentation"
      className="fixed inset-0 z-[1000] flex justify-end animate-in fade-in duration-200"
    >
      {/* Dark Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity cursor-pointer"
      />

      {/* Slide-over Drawer Panel */}
      <div className="relative w-full max-w-2xl bg-[var(--bg-card)] border-l border-[var(--border-strong)] shadow-2xl flex flex-col h-full z-10 text-[var(--text-primary)]">
        {/* ── Drawer Header ─────────────────────────────────────────────────── */}
        <div className="p-4 sm:p-5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/70 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="size-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-indigo-600/30 border border-indigo-400/30">
              <Sparkles size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0 truncate">
                  Firmware Security Copilot
                </h3>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                  Claude Bedrock
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] m-0 truncate font-mono">
                {audit.asset?.vendor} {audit.asset?.device_model} ({audit.asset?.architecture}) · Risk {audit.risk_score}/100
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetChat}
              title="Reset Conversation"
              className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-default)] transition-colors cursor-pointer"
            >
              <RotateCcw size={16} />
            </button>
            <span className="hidden sm:inline-block text-[10px] font-mono text-[var(--text-muted)] px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)]">
              ESC
            </span>
            <button
              type="button"
              onClick={onClose}
              title="Close Copilot (Esc)"
              className="size-8 flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* ── Chat Messages Body ────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';

            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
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
                          onClick={() => handleCopyText(msg.content, msg.id)}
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
                            onClick={() => handleSendMessage(chip)}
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
          })}

          {loading && (
            <div className="flex gap-3 justify-start items-center">
              <div className="size-8 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shrink-0">
                <Loader2 size={16} className="animate-spin text-indigo-400" />
              </div>
              <div className="rounded-2xl p-3.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center gap-2">
                <div className="size-2 rounded-full bg-indigo-500 animate-bounce" />
                <div className="size-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.2s]" />
                <div className="size-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.4s]" />
                <span className="text-xs font-mono text-[var(--text-muted)] ml-2">
                  Claude Bedrock reasoning...
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* ── Suggested Prompt Chips Toolbar ───────────────────────────────── */}
        {messages.length <= 2 && (
          <div className="px-4 py-2.5 bg-[var(--bg-elevated)]/50 border-t border-[var(--border-default)] flex items-center gap-2 overflow-x-auto shrink-0 scrollbar-none">
            {DEFAULT_PROMPT_CHIPS.map((chip, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(chip)}
                className="px-3 py-1.5 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap transition-colors cursor-pointer shrink-0"
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {/* ── Input Box & Send Bar ──────────────────────────────────────────── */}
        <div className="p-4 border-t border-[var(--border-default)] bg-[var(--bg-card)] shrink-0">
          <div className="relative rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all">
            <textarea
              ref={textareaRef}
              rows={2}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about vulnerabilities, Ghidra decompilation, compiler flags, or attack mitigation..."
              className="w-full px-4 py-3 text-xs bg-transparent text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none resize-none font-sans"
            />

            <div className="px-3 pb-2.5 flex items-center justify-between">
              <span className="text-[10px] font-mono text-[var(--text-muted)]">
                Press <kbd className="px-1 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-default)]">Enter</kbd> to send, <kbd className="px-1 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-default)]">Shift+Enter</kbd> for newline
              </span>

              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={!inputValue.trim() || loading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all shadow-md shadow-indigo-600/30 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>Send</span>
                <Send size={12} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(drawerContent, document.body) : null;
}
