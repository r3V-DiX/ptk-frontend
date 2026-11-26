'use client';
// src/components/ui/CurrencySelector.tsx
// Authoritative Pentoolkit V2 Currency Changer Component

import React, { useState, useRef, useEffect } from 'react';
import { CaretDown, Check, Coins } from '@phosphor-icons/react';
import { useCurrency, type CurrencyCode, SUPPORTED_CURRENCIES } from '@/contexts/currency-context';
import { cn } from '@/lib/cn';

interface CurrencySelectorProps {
  variant?: 'dropdown' | 'pills' | 'compact';
  className?: string;
  align?: 'left' | 'right';
  showLabel?: boolean;
  buttonClassName?: string;
}

export function CurrencySelector({
  variant = 'dropdown',
  className = '',
  align = 'right',
  showLabel = false,
  buttonClassName = '',
}: CurrencySelectorProps) {
  const { currency, setCurrency, currentCurrency } = useCurrency();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Handle ESC key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (variant === 'pills') {
    return (
      <div className={`inline-flex items-center p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] ${className}`}>
        {SUPPORTED_CURRENCIES.slice(0, 5).map((c) => (
          <button
            key={c.code}
            type="button"
            onClick={() => setCurrency(c.code)}
            className={`px-2.5 py-1 text-xs font-bold font-mono rounded-lg transition-all cursor-pointer border-none flex items-center gap-1.5 ${
              currency === c.code
                ? 'bg-[var(--bg-card)] text-indigo-400 shadow-2xs'
                : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            title={`${c.name} (${c.code})`}
          >
            <span>{c.flag}</span>
            <span>{c.code}</span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={`relative inline-block text-left ${className}`} ref={containerRef}>
      {showLabel && (
        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
          Currency
        </span>
      )}

      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className={cn(
          'inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border shadow-2xs',
          isOpen
            ? 'bg-[var(--bg-card)] border-indigo-500/50 text-[var(--text-primary)] ring-2 ring-indigo-500/20'
            : 'bg-[var(--bg-elevated)] border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]',
          buttonClassName
        )}
      >
        <span className="text-sm leading-none">{currentCurrency.flag}</span>
        <span className="font-mono tracking-tight">{currentCurrency.code}</span>
        <span className="text-[var(--text-muted)] font-normal text-[11px]">({currentCurrency.symbol.trim()})</span>
        <CaretDown
          size={12}
          weight="bold"
          className={`transition-transform text-[var(--text-muted)] ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Dropdown Menu Popover */}
      {isOpen && (
        <div
          className={`absolute ${
            align === 'left' ? 'left-0' : 'right-0'
          } mt-2 w-60 rounded-2xl bg-[var(--bg-card,#ffffff)] dark:bg-slate-900 border border-[var(--border-default,rgba(15,23,42,0.15))] shadow-2xl p-1.5 backdrop-blur-xl animate-fadeUp origin-top`}
          style={{ minWidth: '220px', zIndex: 9999, boxShadow: '0 20px 40px -15px rgba(0,0,0,0.25), 0 0 0 1px rgba(0,0,0,0.06)' }}
        >
          <div className="px-2.5 py-1.5 mb-1 border-b border-[var(--border-subtle,rgba(15,23,42,0.08))] flex items-center justify-between text-[11px] font-bold text-[var(--text-muted,#64748b)] uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <Coins size={13} className="text-indigo-500" />
              Select Currency
            </span>
            <span className="text-[10px] lowercase text-[var(--text-muted,#64748b)] font-normal">8 supported</span>
          </div>

          <div className="max-h-64 overflow-y-auto space-y-0.5 custom-scrollbar">
            {SUPPORTED_CURRENCIES.map((c) => {
              const isSelected = currency === c.code;
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => {
                    setCurrency(c.code);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs transition-all cursor-pointer border-none text-left ${
                    isSelected
                      ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-bold'
                      : 'bg-transparent text-[var(--text-secondary,#334155)] hover:bg-[var(--bg-elevated,#f8fafc)] dark:hover:bg-slate-800 hover:text-[var(--text-primary,#0f172a)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-base leading-none">{c.flag}</span>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-[var(--text-primary,#0f172a)] dark:text-slate-100">{c.code}</span>
                        <span className="text-[11px] text-[var(--text-muted,#64748b)]">({c.symbol.trim()})</span>
                      </div>
                      <span className="text-[10px] text-[var(--text-muted,#64748b)] block leading-tight">{c.name}</span>
                    </div>
                  </div>

                  {isSelected && (
                    <Check size={14} weight="bold" className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
