'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { logger } from '@/lib/utils/logger';
import { extractApiError } from '@/lib/utils/api-error';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: unknown;
}

export class FeatureErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: unknown): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    const err = error instanceof Error ? error : new Error(String(error || 'Unknown rendering error'));
    logger.error('[FeatureErrorBoundary caught error]', err, {
      componentStack: errorInfo?.componentStack,
    });
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    try {
      if (this.props.onReset) {
        this.props.onReset();
      }
    } catch {
      // Safe fallback if onReset callback throws
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          style={{
            padding: '16px',
            margin: '8px 0',
            borderRadius: '8px',
            backgroundColor: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.25)',
            color: '#f87171',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>
              {this.props.fallbackTitle || 'Component failed to load'}
            </span>
            <button
              onClick={this.handleReset}
              style={{
                fontSize: '0.75rem',
                padding: '4px 10px',
                borderRadius: '4px',
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#fee2e2',
                cursor: 'pointer',
              }}
            >
              Retry
            </button>
          </div>
          <p style={{ fontSize: '0.8rem', color: '#cbd5e1', margin: 0 }}>
            {this.props.fallbackMessage || (this.state.error ? extractApiError(this.state.error, 'An unexpected rendering error occurred in this section.') : 'An unexpected rendering error occurred in this section.')}
          </p>
        </div>
      );
    }

    return this.props.children;
  }
}

export default FeatureErrorBoundary;
