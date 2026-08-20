'use client';

// ─── CopilotDrawer ────────────────────────────────────────────────────────────
// The main orchestrator: opens as a right-side drawer, fetches the briefing,
// streams text into the conversation, renders AttentionCards + SuggestedActions
// as natural continuations of each AI message.

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useShellStore } from '@/lib/store/shellStore';
import { ptkClient } from '@/lib/api/client';
import { sessionStore } from '@/lib/store/sessionStore';
import { orgStore } from '@/lib/store/orgStore';
import { parsePageContext } from '@/lib/shell/context-engine';
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';

import { CopilotHeader } from './CopilotHeader';
import { UserMessage, AIMessage } from './CopilotMessages';
import { ThinkingSequence, ErrorMessage, NoDataMessage } from './CopilotStates';
import { CopilotInput } from './CopilotInput';

import type { BriefingData, Message, SuggestedAction, CopilotAction } from './copilot-types';
import { getPagePrompts } from './copilot-types';

const PTK_BASE_URL = process.env.NEXT_PUBLIC_PTK_URL || "http://localhost:8000";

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
    // Extract target from prose: "nginx:latest: 21 critical..." -> "nginx:latest"
    const targetMatch = topTarget.match(/^([^:]+):/);
    const target = targetMatch ? targetMatch[1].trim() : topTarget.split(/\s+/).slice(0, 3).join(' ');
    actions.push({
      label: `Investigate ${target}`,
      href:  `/dashboard/findings?q=${encodeURIComponent(target)}`,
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
  const router    = useRouter();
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
  // The step counter is reset by the send handlers (fetchBriefing/sendChat)
  // when they enter the thinking state — no synchronous setState-in-effect.
  useEffect(() => {
    if (loadState !== 'thinking') return;
    stepTimerRef.current = setInterval(() => {
      setThinkingStep(s => Math.min(s + 1, 3));
    }, STEP_INTERVAL);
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

  // ── Scroll lock (mobile full-screen mode) ─────────────────────────────────
  useEffect(() => {
    if (!copilotOpen) return;
    const isMobile = window.matchMedia('(max-width: 640px)').matches;
    if (!isMobile) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [copilotOpen]);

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
    setThinkingStep(0);
    setErrMsg('');

    try {
      const { data: res }: { data: BriefingResponse } = await ptkClient.get(
        '/api/v2/dashboard/briefing', { signal: ac.signal }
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

  // ── Follow-up chat via SSE streaming ──────────────────────────────────────
  const sendChat = useCallback(async (question: string) => {
    abortRef.current?.abort();
    const ac = new AbortController(); abortRef.current = ac;

    const userId = `u-${++msgCountRef.current}`;
    setMessages(prev => [...prev, { id: userId, role: 'user', text: question }]);
    setLoadState('thinking');
    setThinkingStep(0);
    setErrMsg('');

    const aiId = `ai-${++msgCountRef.current}`;
    let aiText = '';
    let aiAction: CopilotAction | undefined;

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      const token = sessionStore.getBearerToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const orgId = sessionStore.getActiveOrgId() || orgStore.getOrgId();
      if (orgId && orgId !== 'personal') headers['X-Org-ID'] = orgId;
      else headers['X-Org-ID'] = 'personal';

      const response = await fetch(`${PTK_BASE_URL}/api/v2/copilot/chat`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          message: question,
          history: messages.slice(-6).map(m => ({ role: m.role, content: m.text })),
          page_context: pathname,
        }),
        signal: ac.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      if (!response.body) {
        throw new Error('No response body for streaming');
      }

      // Add placeholder AI message with streaming enabled
      setMessages(prev => [...prev, {
        id: aiId,
        role: 'ai',
        text: '',
        chat: true,
        streaming: true,
        actions: buildChatActions(prompts),
      }]);
      setLoadState('ready');

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let lastScroll = 0;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        let tokensInChunk = '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const jsonStr = trimmed.slice(5).trim();
          if (!jsonStr) continue;
          try {
            const data = JSON.parse(jsonStr);
            if (data.token !== undefined && data.token !== null) {
              const tokenText = typeof data.token === 'string'
                ? data.token
                : Array.isArray(data.token)
                  ? data.token.map((t: any) => typeof t === 'string' ? t : (t?.text ?? t?.content ?? '')).join('')
                  : typeof data.token === 'object'
                    ? (data.token.text ?? data.token.content ?? JSON.stringify(data.token))
                    : String(data.token);
              tokensInChunk += tokenText;
            }
            if (data.action) {
              aiAction = data.action;
              setMessages(prev => prev.map(m => m.id === aiId ? { ...m, action: data.action } : m));
              if (data.action.url) {
                setTimeout(() => {
                  router.push(data.action.url);
                }, 750);
              }
            }
          } catch {
            // Ignore partial json parse errors
          }
        }

        if (tokensInChunk) {
          aiText += tokensInChunk;
          setMessages(prev => prev.map(m => m.id === aiId ? { ...m, text: aiText } : m));
          const now = Date.now();
          if (now - lastScroll > 100) {
            lastScroll = now;
            scrollToBottom();
          }
        }
      }


      // Finalize message state
      setMessages(prev => prev.map(m => m.id === aiId ? {
        ...m,
        text: aiText || 'Response received.',
        action: aiAction,
      } : m));

    } catch (err: unknown) {
      const name = (err as { name?: string }).name;
      if (name === 'CanceledError' || name === 'AbortError') return;

      // Fallback to briefing chat endpoint if copilot endpoint fails
      try {
        const { data: res }: { data: ChatResponse } = await ptkClient.post(
          '/api/v2/dashboard/briefing/chat',
          { question },
          { signal: ac.signal },
        );

        if (res.status === 'ready' && res.answer) {
          setMessages(prev => [...prev, {
            id: aiId,
            role:      'ai',
            text:      res.answer!,
            chat:      true,
            streaming: true,
            actions:   buildChatActions(prompts),
          }]);
          setLoadState('ready');
        } else {
          setErrMsg(res.message ?? 'I could not answer that right now.');
          setLoadState('error');
        }
      } catch {
        setErrMsg("I couldn't complete my analysis. Please try again in a moment.");
        setLoadState('error');
      }
    }
  }, [messages, pathname, prompts, router, scrollToBottom]);

  // ── Auto-fetch on first open ──────────────────────────────────────────────
  useEffect(() => {
    if (!copilotOpen || loadState !== 'idle') return;
    const t = setTimeout(() => fetchBriefing(), 80);
    return () => clearTimeout(t);
  }, [copilotOpen, loadState, fetchBriefing]);

  const [isExpanded, setIsExpanded] = useState(false);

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
      {/* Non-blocking backdrop for dismiss on outside click */}
      <div onClick={closeCopilot} aria-hidden="true" className="sh-copilot-backdrop" />

      {/* Modern Floating Copilot Window */}
      <aside
        role="complementary"
        aria-label="AI Security Copilot"
        className={`sh-copilot-drawer ${isExpanded ? 'sh-copilot-drawer--expanded' : ''}`}
      >
        <CopilotHeader
          pageLabel={pageCtx.label}
          isThinking={isThinking}
          isExpanded={isExpanded}
          onToggleExpand={() => setIsExpanded(v => !v)}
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
            padding: '16px 14px',
            display: 'flex', flexDirection: 'column', gap: 16,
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
    </>
  );
}
