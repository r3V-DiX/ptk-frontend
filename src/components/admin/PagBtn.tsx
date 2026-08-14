'use client';

export function PagBtn({ disabled, onClick, children }: {
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className="inline-flex items-center justify-center rounded border border-border px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 enabled:bg-surface-1 enabled:text-text-secondary enabled:hover:border-[var(--border-strong)] enabled:hover:bg-surface-2 enabled:hover:text-text-primary"
    >
      {children}
    </button>
  );
}
