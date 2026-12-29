'use client';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  TargetAuthorizationModal,
  hasConfirmedTargetAuthorization,
  markTargetAuthorizationConfirmed,
} from '@/features/ai-pentest/components/TargetAuthorizationModal';

const WARNING_TEXT =
  'Only scan websites and systems that you own or have explicit permission to test. Unauthorized security testing may result in legal consequences or abuse complaints.';
const CHECKBOX_TEXT = 'I confirm that I am authorized to test this target.';

beforeEach(() => {
  window.sessionStorage.clear();
});

describe('TargetAuthorizationModal', () => {
  it('shows the warning message and disables Continue until the checkbox is checked', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <TargetAuthorizationModal
        open
        targetHost="app.example.com"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    expect(screen.getByText(WARNING_TEXT)).toBeInTheDocument();
    const checkbox = screen.getByRole('checkbox', { name: CHECKBOX_TEXT });
    expect(checkbox).not.toBeChecked();

    const continueBtn = screen.getByRole('button', { name: 'Continue' });
    expect(continueBtn).toBeDisabled();

    fireEvent.click(continueBtn);
    expect(onConfirm).not.toHaveBeenCalled();

    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(continueBtn).toBeEnabled();

    fireEvent.click(continueBtn);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('calls onCancel when Cancel is clicked without confirming', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <TargetAuthorizationModal
        open
        targetHost="app.example.com"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('remembers confirmation per target in sessionStorage to avoid repeated popups', () => {
    expect(hasConfirmedTargetAuthorization('tgt-1')).toBe(false);
    expect(hasConfirmedTargetAuthorization('tgt-2')).toBe(false);

    markTargetAuthorizationConfirmed('tgt-1');

    expect(hasConfirmedTargetAuthorization('tgt-1')).toBe(true);
    expect(hasConfirmedTargetAuthorization('tgt-2')).toBe(false);
  });
});
