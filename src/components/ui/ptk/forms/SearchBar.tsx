'use client';
// src/components/ui/ptk/forms/SearchBar.tsx
// Search input with leading icon and optional clear button.

import React, { useRef } from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  compact?: boolean;
  autoFocus?: boolean;
  onClear?: () => void;
  className?: string;
  'aria-label'?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Search…',
  compact = false,
  autoFocus = false,
  onClear,
  className = '',
  'aria-label': ariaLabel = 'Search',
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClear = () => {
    onChange('');
    onClear?.();
    inputRef.current?.focus();
  };

  return (
    <div className={['ptk-search', compact ? 'ptk-search--sm' : '', className].filter(Boolean).join(' ')}>
      <span className="ptk-search__icon" aria-hidden="true">
        <Search size={compact ? 11 : 13} />
      </span>
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        aria-label={ariaLabel}
        className="ptk-search__input"
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="ptk-search__clear"
        >
          <X size={11} />
        </button>
      )}
    </div>
  );
}
