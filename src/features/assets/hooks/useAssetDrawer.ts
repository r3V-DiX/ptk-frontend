// src/features/assets/hooks/useAssetDrawer.ts
// Hook for Asset Drawer state management

import { useState, useCallback, useEffect } from 'react';
import type { DrawerState, DrawerPanel } from '../types';

interface UseAssetDrawerReturn {
  state: DrawerState;
  open: (assetId: string, initialPanel?: DrawerPanel) => void;
  close: () => void;
  setPanel: (panel: DrawerPanel) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export function useAssetDrawer(): UseAssetDrawerReturn {
  const [state, setState] = useState<DrawerState>({
    isOpen: false,
    assetId: null,
    activePanel: 'overview',
    isLoading: false,
    error: null,
  });

  // Focus management - trap focus when drawer opens
  useEffect(() => {
    if (!state.isOpen) return;

    const drawer = document.querySelector('[data-asset-drawer]');
    if (!drawer) return;

    const focusableElements = drawer.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    firstElement?.focus();

    const handleTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement?.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement?.focus();
        }
      }
    };

    document.addEventListener('keydown', handleTab);
    return () => document.removeEventListener('keydown', handleTab);
  }, [state.isOpen]);

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (state.isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [state.isOpen]);

  const close = useCallback(() => {
    setState(prev => ({
      ...prev,
      isOpen: false,
      assetId: null,
      isLoading: false,
      error: null,
    }));
  }, []);

  // Escape key to close
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && state.isOpen) {
        close();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [state.isOpen, close]);

  const open = useCallback((assetId: string, initialPanel: DrawerPanel = 'overview') => {
    setState({
      isOpen: true,
      assetId,
      activePanel: initialPanel,
      isLoading: true,
      error: null,
    });
  }, []);

  const setPanel = useCallback((panel: DrawerPanel) => {
    setState(prev => ({ ...prev, activePanel: panel }));
  }, []);

  const setLoading = useCallback((isLoading: boolean) => {
    setState(prev => ({ ...prev, isLoading }));
  }, []);

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error }));
  }, []);

  return {
    state,
    open,
    close,
    setPanel,
    setLoading,
    setError,
  };
}