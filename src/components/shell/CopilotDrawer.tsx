'use client';

// ─── CopilotDrawer ────────────────────────────────────────────────────────────
// The main orchestrator: opens as a right-side drawer, fetches the briefing,
// streams text into the conversation, renders AttentionCards + SuggestedActions
// as natural continuations of each AI message.

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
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

import { getApiBaseUrl } from '@/lib/api/client';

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

// ─── BotMascot ───────────────────────────────────────────────────────────────

function BotMascot({ size = 84 }: { size?: number }) {
  return (
    <div style={{ animation: 'sh-bot-bob 2.2s ease-in-out infinite' }}>
      <svg width={size} height={size} viewBox="0 0 120 120" fill="none">
        <defs><linearGradient id="sh-bg" x1="20" y1="20" x2="100" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#c084fc"/><stop offset="100%" stopColor="#7c3aed"/>
        </linearGradient></defs>
        <rect x="22" y="30" width="76" height="62" rx="23" fill="url(#sh-bg)"/>
        <rect x="32" y="42" width="56" height="26" rx="11" fill="#0a0a14"/>
        <g className="sh-bot-eye"><circle cx="48" cy="55" r="8.5" fill="white"/><circle cx="48" cy="55" r="4.5" fill="#1e1b4b"/></g>
        <g className="sh-bot-eye-r"><circle cx="72" cy="55" r="8.5" fill="white"/><circle cx="72" cy="55" r="4.5" fill="#1e1b4b"/></g>
      </svg>
    </div>
  );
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

  const abortRef          = useRef<AbortController | null>(null);
  const bodyRef           = useRef<HTMLDivElement>(null);
  const stepTimerRef      = useRef<ReturnType<typeof setInterval> | null>(null);
  const msgCountRef       = useRef(0);
  const closeFadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const botMascotRef      = useRef<HTMLDivElement>(null);
  // Mutable ref so the outside-click handler always reads the latest animPhase
  // without needing it as an effect dependency (avoids re-registering every render).
  const animPhaseRef      = useRef<typeof animPhase>('closed');

  // ── Genie animation state ─────────────────────────────────────────────────
  const drawerRef   = useRef<HTMLElement | null>(null);
  const genieRafRef = useRef<number>(0);
  const [mounted,    setMounted]    = useState(false);
  const [showBot,    setShowBot]    = useState(false);
  const [botSoftHide,setBotSoftHide]= useState(false);
  const [animPhase,  setAnimPhase]  = useState<'closed'|'opening'|'open'|'closing'>('closed');
  animPhaseRef.current = animPhase; // keep ref in sync with state for event handlers
  useEffect(() => { setMounted(true); }, []);

  // ── Cleanup rAF + pending timers on unmount ───────────────────────────────
  useEffect(() => {
    return () => {
      cancelAnimationFrame(genieRafRef.current);
      if (closeFadeTimerRef.current) clearTimeout(closeFadeTimerRef.current);
      if (closeHideTimerRef.current) clearTimeout(closeHideTimerRef.current);
    };
  }, []);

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

  // ── Click outside to close ────────────────────────────────────────────────
  // Only fires when the panel is fully open (animPhaseRef guards against clicks
  // during the genie animations). The trigger button in AskCopilotNav has
  // onMouseDown stopPropagation so its own onClick handles open/close without
  // this handler also firing and causing a double-toggle.
  useEffect(() => {
    if (!copilotOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (animPhaseRef.current !== 'open') return;
      if (drawerRef.current?.contains(e.target as Node)) return;
      // Let the trigger button's own onClick={toggleCopilot} handle close.
      if ((e.target as Element).closest?.('.sh-copilot-pill')) return;
      closeCopilot();
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [copilotOpen, closeCopilot]);

  // ── Clear runGenie inline-style overrides after React re-renders post-open ─
  // runGenie keeps el.style.opacity='1' alive through the final paint of the
  // opening animation so that the browser never sees a opacity:0 frame from
  // the --animating class between "animation done" and "React removes the class".
  // This effect clears those inline overrides AFTER React has committed the
  // render that removes --animating, making the cleanup invisible to the user.
  useEffect(() => {
    if (animPhase !== 'open') return;
    const el = drawerRef.current;
    if (!el) return;
    el.style.opacity       = '';
    el.style.visibility    = '';
    el.style.pointerEvents = '';
  }, [animPhase]);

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

  // ── Genie helpers ─────────────────────────────────────────────────────────
  const GENIE_DUR = 550;
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const lerp  = (a: number, b: number, t: number)   => a + (b - a) * t;
  const eioC  = (t: number) => t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3) / 2;

  const runGenie = useCallback((dir: 'open' | 'close', onDone: () => void) => {
    const drawerEl = drawerRef.current;
    if (!drawerEl) { onDone(); return; }

    // Use actual rendered size so expanded mode and mobile work correctly
    const rect = drawerEl.getBoundingClientRect();
    const W = rect.width;
    const H = rect.height;

    // Dock = mascot centre in element-relative coords
    const mascotRect = botMascotRef.current?.getBoundingClientRect();
    const dockVp = mascotRect
      ? { x: mascotRect.left + mascotRect.width  / 2, y: mascotRect.top  + mascotRect.height / 2 }
      : { x: window.innerWidth - 70,                  y: window.innerHeight - 66 };
    const dock = { x: dockVp.x - rect.left, y: dockVp.y - rect.top };

    // Take over from React: show the real drawer and disable pointer events while animating.
    // Inline style wins over the --animating class that React may apply during this phase.
    drawerEl.style.opacity       = '1';
    drawerEl.style.visibility    = 'visible';
    drawerEl.style.pointerEvents = 'none';

    const start = performance.now();
    cancelAnimationFrame(genieRafRef.current);

    // 32 polygon points gives a smoother neck curve than 20
    const NUM_STEPS = 32;
    // Bottom rows lead for both open and close (macOS genie style).
    // 0.55 keeps the divisor (1 - rowStart) above 0.45 at all times.
    const STAGGER = 0.55;

    const frame = (now: number) => {
      const t = Math.min((now - start) / GENIE_DUR, 1);

      const leftPts:  string[] = [];
      const rightPts: string[] = [];

      for (let i = 0; i <= NUM_STEPS; i++) {
        const rowFrac  = i / NUM_STEPS;
        const r        = rowFrac * H;
        // Bottom row (rowFrac=1) always has rowStart=0 → leads the animation.
        // Top row (rowFrac=0) has rowStart=STAGGER → follows last.
        const rowStart = (1 - rowFrac) * STAGGER;
        const e        = eioC(clamp((t - rowStart) / (1 - rowStart), 0, 1));

        let leftRel: number, rightRel: number, destYRel: number;
        if (dir === 'close') {
          leftRel  = lerp(0, dock.x, e);
          rightRel = lerp(W, dock.x, e);
          destYRel = lerp(r, dock.y, e);
        } else {
          leftRel  = lerp(dock.x, 0, e);
          rightRel = lerp(dock.x, W, e);
          destYRel = lerp(dock.y, r, e);
        }

        leftPts.push(`${leftRel.toFixed(1)}px ${destYRel.toFixed(1)}px`);
        rightPts.push(`${rightRel.toFixed(1)}px ${destYRel.toFixed(1)}px`);
      }

      drawerEl.style.clipPath = 'polygon(' + [...leftPts, ...[...rightPts].reverse()].join(', ') + ')';

      if (t < 1) {
        genieRafRef.current = requestAnimationFrame(frame);
      } else {
        drawerEl.style.clipPath = '';
        if (dir === 'close') {
          // For close: clear inline overrides now so the --animating class
          // (opacity:0) hides the panel before React removes it from the DOM.
          drawerEl.style.opacity       = '';
          drawerEl.style.visibility    = '';
          drawerEl.style.pointerEvents = '';
        }
        // For open: keep opacity/visibility inline overrides alive until the
        // useEffect below clears them after React has committed the re-render
        // that removes --animating. Clearing them here would make the browser
        // paint one opacity:0 frame before React's re-render fires.
        onDone();
      }
    };

    genieRafRef.current = requestAnimationFrame(frame);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Genie open/close on copilotOpen change ────────────────────────────────
  useEffect(() => {
    if (copilotOpen) {
      setShowBot(true); setBotSoftHide(false); setAnimPhase('opening');
      const timer = setTimeout(() => {
        setBotSoftHide(true);
        runGenie('open', () => { setAnimPhase('open'); setShowBot(false); setBotSoftHide(false); });
      }, 550);
      return () => clearTimeout(timer);
    } else {
      if (animPhase === 'closed') return;
      setAnimPhase('closing');
      // Show the mascot at the target dock position immediately (soft-hidden → fades in)
      // so the panel visibly squishes toward something rather than empty space.
      setShowBot(true); setBotSoftHide(true);
      closeFadeTimerRef.current = setTimeout(() => setBotSoftHide(false), 80);
      runGenie('close', () => {
        setAnimPhase('closed');
        // Mascot is already visible; pause briefly then fade it out
        closeHideTimerRef.current = setTimeout(() => {
          setBotSoftHide(true);
          // clearTimeout + re-assign is safe because closeHideTimerRef is shared
          closeHideTimerRef.current = setTimeout(() => setShowBot(false), 300);
        }, 400);
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [copilotOpen]);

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

      const response = await fetch(`${getApiBaseUrl()}/api/v2/copilot/chat`, {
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

  const isThinking = loadState === 'thinking';

  return (
    <>
      {showBot && mounted && createPortal(
        <div ref={botMascotRef} style={{
          position: 'fixed', bottom: 24, right: 28, zIndex: 9998,
          opacity:   botSoftHide ? 0 : 1,
          transform: botSoftHide ? 'scale(0.88)' : 'scale(1)',
          transition: 'opacity 0.3s ease, transform 0.3s ease',
        }}>
          <BotMascot />
        </div>,
        document.body
      )}

      {(copilotOpen || animPhase !== 'closed') && (
        <aside
          ref={drawerRef as React.RefObject<HTMLElement>}
          role="complementary"
          aria-label="AI Security Copilot"
          className={[
            'sh-copilot-drawer',
            isExpanded        ? 'sh-copilot-drawer--expanded'  : '',
            animPhase !== 'open' ? 'sh-copilot-drawer--animating' : '',
          ].join(' ')}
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
      )}
    </>
  );
}
