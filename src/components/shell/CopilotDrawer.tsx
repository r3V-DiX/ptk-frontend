'use client';

// ─── CopilotDrawer ────────────────────────────────────────────────────────────
// The main orchestrator: opens as a right-side drawer, fetches the briefing,
// streams text into the conversation, renders AttentionCards + SuggestedActions
// as natural continuations of each AI message.

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { useShellStore } from '@/lib/store/shellStore';
import { ptkClient } from '@/lib/api/client';
import { parsePageContext } from '@/lib/shell/context-engine';
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';

import { CopilotHeader } from './CopilotHeader';
import { UserMessage, AIMessage } from './CopilotMessages';
import { ThinkingSequence, ErrorMessage, NoDataMessage } from './CopilotStates';
import { CopilotInput } from './CopilotInput';

import type { BriefingData, Message, SuggestedAction } from './copilot-types';
import { getPagePrompts } from './copilot-types';

// ─── Backend response types ───────────────────────────────────────────────────

interface BriefingResponse {
  status:   'ready' | 'no_data' | 'insufficient_data' | 'unavailable' | 'error';
  briefing: BriefingData | null;
  message?: string;
}

interface ChatResponse {
  status:  'ready' | 'no_data' | 'error';
  answer:  string | null;
  message?: string;
}

type LoadState = 'idle' | 'thinking' | 'ready' | 'error' | 'no_data';

const STEP_INTERVAL = 700;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildBriefingText(briefing: BriefingData, firstName: string): string {
  const greeting = firstName ? `Hi ${firstName} 👋 ` : '';
  // Use the change_reason as the natural opener; fall back to score_summary.
  // Deliberately do NOT repeat the score as a number here — the narrative
  // text from the backend already mentions it. The insight cards below show
  // the targets, not another score widget.
  return `${greeting}${briefing.change_reason || briefing.score_summary}`;
}

function buildBriefingActions(briefing: BriefingData, prompts: SuggestedAction[]): SuggestedAction[] {
  // Always lead with the most contextual action: go to the riskiest target
  const topTarget = briefing.needs_attention?.[0];
  const actions: SuggestedAction[] = [];

  if (topTarget) {
    actions.push({
      label: `Investigate ${topTarget.target}`,
      href:  `/dashboard/findings?q=${encodeURIComponent(topTarget.target)}`,
    });
  }

  // Add 2–3 prompt-based follow-ups from the page context
  actions.push(...prompts.slice(0, topTarget ? 2 : 3));

  return actions;
}

function buildChatActions(prompts: SuggestedAction[]): SuggestedAction[] {
  return prompts.slice(0, 3);
}

// ─── CopilotDrawer ────────────────────────────────────────────────────────────

export function CopilotDrawer() {
  const { copilotOpen, closeCopilot } = useShellStore();
  const { user }  = useAuth();
  const pathname  = usePathname();
  const pageCtx   = useMemo(() => parsePageContext(pathname), [pathname]);
  const prompts   = useMemo(() => getPagePrompts(pageCtx.kind), [pageCtx.kind]);

  const [loadState,    setLoadState]    = useState<LoadState>('idle');
  const [messages,     setMessages]     = useState<Message[]>([]);
  const [thinkingStep, setThinkingStep] = useState(0);
  const [inputVal,     setInputVal]     = useState('');
  const [errMsg,       setErrMsg]       = useState('');

  const abortRef     = useRef<AbortController | null>(null);
  const bodyRef      = useRef<HTMLDivElement>(null);
  const stepTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const msgCountRef  = useRef(0);

  // ── Thinking step ticker ──────────────────────────────────────────────────
  useEffect(() => {
    if (loadState === 'thinking') {
      setThinkingStep(0);
      stepTimerRef.current = setInterval(() => {
        setThinkingStep(s => Math.min(s + 1, 3));
      }, STEP_INTERVAL);
    } else {
      if (stepTimerRef.current) { clearInterval(stepTimerRef.current); stepTimerRef.current = null; }
    }
    return () => { if (stepTimerRef.current) { clearInterval(stepTimerRef.current); stepTimerRef.current = null; } };
  }, [loadState]);

  // ── Scroll to bottom ──────────────────────────────────────────────────────
  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: 'smooth' });
    }, 60);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages.length, loadState, scrollToBottom]);

  // ── Escape to close ───────────────────────────────────────────────────────
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') closeCopilot(); };
    if (copilotOpen) document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [copilotOpen, closeCopilot]);

  // ── Mark message streaming done ───────────────────────────────────────────
  const markStreamDone = useCallback((id: string) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, streaming: false } : m));
    scrollToBottom();
  }, [scrollToBottom]);

  // ── Initial briefing ──────────────────────────────────────────────────────
  const fetchBriefing = useCallback(async () => {
    abortRef.current?.abort();
    const ac = new AbortController(); abortRef.current = ac;

    setLoadState('thinking');
    setErrMsg('');

    try {
      const { data: res }: { data: BriefingResponse } = await ptkClient.get(
        '/api/v1/dashboard/briefing', { signal: ac.signal }
      );

      if (res.status === 'ready' && res.briefing) {
        const firstName = msgCountRef.current === 0 && user
          ? getFullName(user).split(' ')[0]
          : '';
        const text = buildBriefingText(res.briefing, firstName);
        const id   = `ai-${++msgCountRef.current}`;

        setMessages(prev => [...prev, {
          id,
          role:      'ai',
          text,
          briefing:  res.briefing!,
          streaming: true,
          actions:   buildBriefingActions(res.briefing!, prompts),
        }]);
        setLoadState('ready');
      } else if (res.status === 'no_data' || res.status === 'insufficient_data') {
        setLoadState('no_data');
      } else {
        setErrMsg(res.message ?? 'Analysis unavailable right now.');
        setLoadState('error');
      }
    } catch (err: unknown) {
      const name = (err as { name?: string }).name;
      if (name === 'CanceledError' || name === 'AbortError') return;
      setErrMsg("I couldn't complete my analysis. Please try again in a moment.");
      setLoadState('error');
    }
  }, [user, prompts]);

  // ── Follow-up chat ────────────────────────────────────────────────────────
  const sendChat = useCallback(async (question: string) => {
    abortRef.current?.abort();
    const ac = new AbortController(); abortRef.current = ac;

    const userId = `u-${++msgCountRef.current}`;
    setMessages(prev => [...prev, { id: userId, role: 'user', text: question }]);
    setLoadState('thinking');
    setErrMsg('');

    try {
      const { data: res }: { data: ChatResponse } = await ptkClient.post(
        '/api/v1/dashboard/briefing/chat',
        { question },
        { signal: ac.signal },
      );

      if (res.status === 'ready' && res.answer) {
        const id = `ai-${++msgCountRef.current}`;
        setMessages(prev => [...prev, {
          id,
          role:      'ai',
          text:      res.answer!,
          chat:      true,
          streaming: true,
          actions:   buildChatActions(prompts),
        }]);
        setLoadState('ready');
      } else if (res.status === 'no_data') {
        setLoadState('no_data');
      } else {
        setErrMsg(res.message ?? 'I could not answer that right now.');
        setLoadState('error');
      }
    } catch (err: unknown) {
      const name = (err as { name?: string }).name;
      if (name === 'CanceledError' || name === 'AbortError') return;
      setErrMsg("I couldn't complete my analysis. Please try again in a moment.");
      setLoadState('error');
    }
  }, [prompts]);

  // ── Auto-fetch on first open ──────────────────────────────────────────────
  useEffect(() => {
    if (!copilotOpen || loadState !== 'idle') return;
    const t = setTimeout(() => fetchBriefing(), 80);
    return () => clearTimeout(t);
  }, [copilotOpen, loadState, fetchBriefing]);

  // ── Send handler ──────────────────────────────────────────────────────────
  const handleSend = useCallback(() => {
    const text = inputVal.trim();
    if (!text || loadState === 'thinking') return;
    setInputVal('');
    sendChat(text);
  }, [inputVal, loadState, sendChat]);

  if (!copilotOpen) return null;

  const isThinking = loadState === 'thinking';

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={closeCopilot}
        aria-hidden="true"
        style={{
          position: 'fixed', inset: 0, zIndex: 298,
          backgroundColor: 'rgba(0,0,0,0.22)',
          backdropFilter: 'blur(6px) saturate(0.8)',
          WebkitBackdropFilter: 'blur(6px) saturate(0.8)',
          animation: 'ptk-fade-in 0.18s ease',
        }}
      />

      {/* Drawer */}
      <aside
        role="complementary"
        aria-label="AI Security Copilot"
        style={{
          position: 'fixed', top: 0, right: 0, bottom: 0, zIndex: 299,
          width: 'min(480px, 100vw)',
          backgroundColor: 'var(--bg-card)',
          borderLeft: '1px solid var(--border-strong)',
          boxShadow: 'var(--shadow-xl)',
          display: 'flex', flexDirection: 'column',
          animation: 'drawer-in 0.22s cubic-bezier(0.16,1,0.3,1)',
          fontFamily: 'var(--font-sans)',
        }}
      >
        <CopilotHeader
          pageLabel={pageCtx.label}
          isThinking={isThinking}
          onRefresh={() => {
            setMessages([]);
            msgCountRef.current = 0;
            setLoadState('idle');
          }}
          onClose={closeCopilot}
        />

        {/* Message thread */}
        <div
          ref={bodyRef}
          style={{
            flex: 1, overflowY: 'auto',
            padding: '20px 16px',
            display: 'flex', flexDirection: 'column', gap: 20,
            scrollbarWidth: 'thin',
            scrollbarColor: 'var(--border-default) transparent',
          }}
        >
          {messages.map(msg =>
            msg.role === 'user'
              ? <UserMessage key={msg.id} text={msg.text} />
              : <AIMessage
                  key={msg.id}
                  message={msg}
                  onClose={closeCopilot}
                  onAction={sendChat}
                  onStreamDone={() => markStreamDone(msg.id)}
                />
          )}

          {isThinking && (
            <ThinkingSequence step={thinkingStep} pageKind={pageCtx.kind} />
          )}
          {loadState === 'error'   && <ErrorMessage   msg={errMsg}   onRetry={fetchBriefing} />}
          {loadState === 'no_data' && <NoDataMessage  onClose={closeCopilot} />}
        </div>

        <CopilotInput
          value={inputVal}
          onChange={setInputVal}
          onSend={handleSend}
          disabled={isThinking}
          placeholder={`Ask about ${pageCtx.label.toLowerCase()}…`}
        />
      </aside>

      {/* Keyframe animations */}
      <style>{`
        @keyframes copilot-spin {
          to { transform: rotate(360deg); }
        }
        @keyframes copilot-dot {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.35; }
          40%            { transform: scale(1);   opacity: 1;    }
        }
      `}</style>
    </>
  );
}
