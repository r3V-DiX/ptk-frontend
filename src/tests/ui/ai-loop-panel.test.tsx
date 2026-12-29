// Path: src/tests/ui/ai-loop-panel.test.tsx
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AiLoopPanel } from '@/features/ai-pentest/components/v2/panels/AiLoopPanel';
import { FindingRow } from '@/features/ai-pentest/components/run/FindingRow';
import {
  MOCK_AI_LOOP_COMPLETED,
  MOCK_AI_LOOP_DISABLED,
  MOCK_AI_LOOP_FALLBACK,
  MOCK_AI_LOOP_FINDINGS,
} from '@/features/ai-pentest/mock/v2-part-d-mock';

describe('AiLoopPanel', () => {
  it('renders step timeline, cost and token totals, and redacts raw credentials', () => {
    const loopWithSecret = {
      ...MOCK_AI_LOOP_COMPLETED,
      steps: [
        {
          ...MOCK_AI_LOOP_COMPLETED.steps![0],
          request: {
            method: 'GET',
            path: '/api/orders/1042?token=super_secret_token_123',
            params: { api_key: 'sk_live_99999' },
            role: 'user',
          },
        },
      ],
    };

    render(
      <AiLoopPanel
        aiLoop={loopWithSecret}
        findings={MOCK_AI_LOOP_FINDINGS}
        onOpenFinding={vi.fn()}
      />,
    );

    expect(screen.getByText('AI hypothesis loop')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('$0.0084')).toBeInTheDocument();
    expect(screen.getByText('1,840')).toBeInTheDocument();
    expect(screen.getByText('460')).toBeInTheDocument();
    expect(screen.getByText('2,300')).toBeInTheDocument();
    expect(screen.getByText('BOLA')).toBeInTheDocument();
    expect(screen.getByText(/cross_tenant_record_read/)).toBeInTheDocument();
    expect(screen.getByText('LLM: Supported')).toBeInTheDocument();
    expect(screen.getByText('Finding')).toBeInTheDocument();

    expect(screen.queryByText(/super_secret_token_123/)).not.toBeInTheDocument();
    expect(screen.queryByText(/sk_live_99999/)).not.toBeInTheDocument();
  });

  it('renders fallback banner with reason and disabled banner', () => {
    const { rerender } = render(<AiLoopPanel aiLoop={MOCK_AI_LOOP_FALLBACK} />);
    expect(screen.getByText('Fallback')).toBeInTheDocument();
    expect(screen.getByText('COST_CAP')).toBeInTheDocument();

    rerender(<AiLoopPanel aiLoop={MOCK_AI_LOOP_DISABLED} />);
    expect(screen.getByText('Disabled')).toBeInTheDocument();
    expect(screen.getByText('AI hypothesis loop is disabled')).toBeInTheDocument();
  });

  it('renders friendly description for REQUEST_TOO_LARGE fallback reason', () => {
    render(
      <AiLoopPanel
        aiLoop={{
          ...MOCK_AI_LOOP_FALLBACK,
          fallback_reason: 'REQUEST_TOO_LARGE',
        }}
      />,
    );
    expect(screen.getByText('Fallback')).toBeInTheDocument();
    expect(
      screen.getByText('AI loop request payload exceeded the maximum byte budget; deterministic checks were used.'),
    ).toBeInTheDocument();
  });
});

describe('FindingRow AI loop badge and confirmed wording', () => {
  it('shows AI loop badge and confirmed wording only when verification_status is CONFIRMED', () => {
    const confirmedAiFinding = MOCK_AI_LOOP_FINDINGS[0];
    const { rerender } = render(<FindingRow finding={confirmedAiFinding} onOpen={vi.fn()} />);

    expect(screen.getByText('AI loop')).toBeInTheDocument();
    expect(
      screen.getByText('Hypothesis proposed by AI; confirmed by code checks and an independent re-test'),
    ).toBeInTheDocument();

    rerender(
      <FindingRow
        finding={{
          ...confirmedAiFinding,
          verified: false,
          verification_status: 'DETECTED',
        }}
        onOpen={vi.fn()}
      />,
    );

    expect(screen.getByText('AI loop')).toBeInTheDocument();
    expect(
      screen.queryByText('Hypothesis proposed by AI; confirmed by code checks and an independent re-test'),
    ).not.toBeInTheDocument();

    rerender(<FindingRow finding={MOCK_AI_LOOP_FINDINGS[1]} onOpen={vi.fn()} />);
    expect(screen.queryByText('AI loop')).not.toBeInTheDocument();
  });
});
