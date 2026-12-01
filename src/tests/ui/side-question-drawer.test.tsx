import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setReducedMotion } from './setup';
import { makeRun } from './fixtures';
import type { SideQuestion } from '@/features/ai-pentest/types';

const hook = vi.hoisted(() => ({
  state: {} as Record<string, unknown>,
  askQuestion: vi.fn(),
  cancelStreaming: vi.fn(),
  clearAll: vi.fn(),
}));

vi.mock('@/features/ai-pentest/hooks/use-side-questions', () => ({
  useSideQuestions: () => ({
    questions: [],
    isLoading: false,
    isSubmitting: false,
    isStreaming: false,
    error: null,
    askQuestion: hook.askQuestion,
    cancelStreaming: hook.cancelStreaming,
    clearAll: hook.clearAll,
    ...hook.state,
  }),
}));

import { SideQuestionDrawer } from '@/features/ai-pentest/components/side-questions/SideQuestionDrawer';

const run = makeRun({ status: 'COMPLETED', current_phase: 'Completed', progress_percent: 100 });
const question = (over: Partial<SideQuestion> = {}): SideQuestion => ({
  id: 'q1', agent_run_id: run.id, question: 'What is queued?', answer: 'Two IDOR probes.', status: 'COMPLETED', ...over,
});
const SUGGESTIONS = [
  'Explain what the active probe is testing',
  'Why was the last test marked secure or inconclusive?',
  'Summarize confirmed findings and severity levels',
  'What attack techniques are queued next in TodoStore?',
];

const renderDrawer = (props: Partial<React.ComponentProps<typeof SideQuestionDrawer>> = {}) => {
  const onClose = vi.fn();
  const utils = render(<SideQuestionDrawer isOpen onClose={onClose} run={run} {...props} />);
  return { onClose, ...utils };
};

beforeEach(() => {
  hook.state = {};
  vi.clearAllMocks();
  setReducedMotion(false);
  Element.prototype.scrollTo = vi.fn();
});
afterEach(() => vi.useRealTimers());

describe('Mission Advisor panel', () => {
  it('renders nothing while closed', () => {
    renderDrawer({ isOpen: false });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('is an accessible modal dialog portalled to <body>, above the app shell', () => {
    const { container } = renderDrawer();
    const dialog = screen.getByRole('dialog', { name: 'Mission Advisor Side Inquiries (/btw)' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(container).not.toContainElement(dialog);
    expect(dialog.closest('.sqd-root')?.parentElement).toBe(document.body);
  });

  it('shows the header, target line and status strip', () => {
    renderDrawer();
    expect(screen.getByRole('heading', { name: 'Mission Advisor' })).toBeInTheDocument();
    expect(screen.getByText('/btw')).toBeInTheDocument();
    expect(screen.getByText('Live Snapshot')).toBeInTheDocument();
    expect(screen.getByTitle('https://api.example.com')).toHaveTextContent('https://api.example.com');
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('Zero impact on main mission loop')).toBeInTheDocument();
  });

  it('omits the status strip when there is no run', () => {
    renderDrawer({ run: null });
    expect(screen.queryByText('Target:')).not.toBeInTheDocument();
  });

  it('sends the same text as before when a suggested query is clicked', async () => {
    renderDrawer();
    const cards = screen.getAllByRole('button', { name: new RegExp(SUGGESTIONS.map((s) => s.replace(/[?]/g, '\\?')).join('|')) });
    expect(cards.map((c) => c.textContent)).toEqual(SUGGESTIONS);
    await userEvent.setup().click(cards[1]);
    expect(hook.askQuestion).toHaveBeenCalledExactlyOnceWith(SUGGESTIONS[1]);
  });

  it('hides the suggestions once there is a conversation', () => {
    hook.state = { questions: [question()] };
    renderDrawer();
    expect(screen.queryByText('Suggested Queries')).not.toBeInTheDocument();
    expect(screen.getByText('Two IDOR probes.')).toBeInTheDocument();
  });

  describe('composer', () => {
    it('Enter sends the trimmed text and clears the field', async () => {
      renderDrawer();
      const input = screen.getByPlaceholderText(/Ask about live probes/);
      await userEvent.setup().type(input, '  hello  {Enter}');
      expect(hook.askQuestion).toHaveBeenCalledExactlyOnceWith('hello');
      expect(input).toHaveValue('');
    });

    it('Shift+Enter adds a newline and does not send', async () => {
      renderDrawer();
      const input = screen.getByPlaceholderText(/Ask about live probes/);
      await userEvent.setup().type(input, 'a{Shift>}{Enter}{/Shift}b');
      expect(hook.askQuestion).not.toHaveBeenCalled();
      expect(input).toHaveValue('a\nb');
    });

    it('keeps Send disabled until there is text, then submits', async () => {
      renderDrawer();
      const send = screen.getByRole('button', { name: 'Send side question' });
      expect(send).toBeDisabled();
      await userEvent.setup().type(screen.getByPlaceholderText(/Ask about live probes/), 'why');
      expect(send).toBeEnabled();
      await userEvent.setup().click(send);
      expect(hook.askQuestion).toHaveBeenCalledExactlyOnceWith('why');
    });

    it('locks the input and offers Stop while streaming', async () => {
      hook.state = { isStreaming: true, questions: [question({ status: 'STREAMING', answer: '' })] };
      renderDrawer();
      expect(screen.getByPlaceholderText(/Ask about live probes/)).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Send side question' })).toBeDisabled();
      await userEvent.setup().click(screen.getByRole('button', { name: /Stop/ }));
      expect(hook.cancelStreaming).toHaveBeenCalledOnce();
    });

    it('disables the input while a question is submitting', () => {
      hook.state = { isSubmitting: true };
      renderDrawer();
      expect(screen.getByPlaceholderText(/Ask about live probes/)).toBeDisabled();
    });
  });

  describe('closing and focus', () => {
    it('Escape closes', async () => {
      const { onClose } = renderDrawer();
      await userEvent.setup().keyboard('{Escape}');
      expect(onClose).toHaveBeenCalledOnce();
    });

    it('clicking the backdrop closes; clicking the panel does not', async () => {
      const { onClose } = renderDrawer();
      await userEvent.setup().click(screen.getByRole('dialog'));
      expect(onClose).not.toHaveBeenCalled();
      fireEvent.click(document.querySelector('.sqd-backdrop') as HTMLElement);
      expect(onClose).toHaveBeenCalledOnce();
    });

    it('the close button closes', async () => {
      const { onClose } = renderDrawer();
      await userEvent.setup().click(screen.getByTitle('Close Drawer (Esc)'));
      expect(onClose).toHaveBeenCalledOnce();
    });

    it('stays mounted for the close animation, then unmounts', () => {
      vi.useFakeTimers();
      const { rerender } = renderDrawer();
      rerender(<SideQuestionDrawer isOpen={false} onClose={vi.fn()} run={run} />);
      expect(screen.getByRole('dialog').closest('.sqd-root')).toHaveAttribute('data-closing', 'true');
      act(() => { vi.advanceTimersByTime(300); });
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('focuses the input on open and restores focus to the opener on close', () => {
      const opener = document.createElement('button');
      document.body.append(opener);
      opener.focus();
      const { rerender } = renderDrawer();
      expect(screen.getByPlaceholderText(/Ask about live probes/)).toHaveFocus();
      rerender(<SideQuestionDrawer isOpen={false} onClose={vi.fn()} run={run} />);
      expect(opener).toHaveFocus();
      opener.remove();
    });

    it('traps Tab inside the dialog', () => {
      renderDrawer();
      const dialog = screen.getByRole('dialog');
      const focusables = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), textarea:not([disabled])'))
        .filter((el) => el.tabIndex >= 0);
      const last = focusables[focusables.length - 1];
      last.focus();
      fireEvent.keyDown(dialog, { key: 'Tab' });
      expect(focusables[0]).toHaveFocus();
      fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true });
      expect(last).toHaveFocus();
    });
  });

  describe('messages', () => {
    it('shows a skeleton and the analysing status while the answer has not started', () => {
      hook.state = { questions: [question({ status: 'STREAMING', answer: '' })] };
      const { container } = renderDrawer();
      expect(screen.getByText('Analyzing Snapshot...')).toBeInTheDocument();
      expect(container.ownerDocument.querySelectorAll('.sqd-skel')).toHaveLength(3);
      expect(screen.queryByText('No response text available.')).not.toBeInTheDocument();
    });

    it('renders streamed text as plain text, never as HTML', () => {
      hook.state = { questions: [question({ status: 'STREAMING', answer: '<img src=x onerror=alert(1)> partial' })] };
      renderDrawer();
      expect(screen.getByText('<img src=x onerror=alert(1)> partial')).toBeInTheDocument();
      expect(document.querySelector('img')).toBeNull();
      expect(document.querySelector('.sqd-skel')).toBeNull();
    });

    it('labels cancelled answers and a finished answer with no text', () => {
      hook.state = { questions: [question({ id: 'b', status: 'COMPLETED', answer: '' }), question({ id: 'a', status: 'CANCELLED', answer: 'Part' })] };
      renderDrawer();
      expect(screen.getByText('Cancelled')).toBeInTheDocument();
      expect(screen.getByText('No response text available.')).toBeInTheDocument();
    });

    it('lists the oldest question first and the newest last', () => {
      hook.state = { questions: [question({ id: 'new', question: 'Newest' }), question({ id: 'old', question: 'Oldest' })] };
      renderDrawer();
      const text = document.querySelector('.sqd-panel')?.textContent ?? '';
      expect(text.indexOf('Oldest')).toBeLessThan(text.indexOf('Newest'));
    });

    it('copies an answer and confirms it', async () => {
      hook.state = { questions: [question()] };
      renderDrawer();
      const user = userEvent.setup();
      const writeText = vi.spyOn(navigator.clipboard, 'writeText');
      await user.click(screen.getByRole('button', { name: /Copy/ }));
      expect(writeText).toHaveBeenCalledWith('Two IDOR probes.');
      expect(screen.getByText('Copied')).toBeInTheDocument();
    });

    it('announces an error and offers to clear the history', async () => {
      hook.state = { error: 'Failed to submit side question', questions: [question()] };
      renderDrawer();
      expect(screen.getByRole('alert')).toHaveTextContent('Failed to submit side question');
      await userEvent.setup().click(screen.getByTitle('Clear Q&A History'));
      expect(hook.clearAll).toHaveBeenCalledOnce();
    });
  });

  describe('jump to latest', () => {
    const scrollFeed = (top: number) => {
      const feed = document.querySelector('.overflow-y-auto') as HTMLElement;
      Object.defineProperties(feed, { scrollHeight: { value: 1000, configurable: true }, clientHeight: { value: 400, configurable: true } });
      feed.scrollTop = top;
      fireEvent.scroll(feed);
      return feed;
    };

    it('appears when the reader scrolls up and scrolls to the newest message when clicked', async () => {
      hook.state = { questions: [question()] };
      renderDrawer();
      const pill = screen.getByText('Jump to latest').closest('button') as HTMLElement;
      expect(pill).toHaveAttribute('aria-hidden', 'true');
      scrollFeed(600);
      scrollFeed(100);
      expect(pill).not.toHaveAttribute('aria-hidden', 'true');
      await userEvent.setup().click(pill);
      expect(Element.prototype.scrollTo).toHaveBeenLastCalledWith({ top: 1000, behavior: 'smooth' });
      expect(pill).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('reduced motion', () => {
    it('still renders every part, and scrolls without animation', async () => {
      setReducedMotion(true);
      hook.state = { questions: [question()] };
      renderDrawer();
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('Two IDOR probes.')).toBeInTheDocument();
      expect(Element.prototype.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'auto' }));
    });

    it('shows the suggestion cards', () => {
      setReducedMotion(true);
      renderDrawer();
      expect(screen.getAllByRole('button').filter((b) => SUGGESTIONS.includes(b.textContent ?? ''))).toHaveLength(4);
    });
  });
});
