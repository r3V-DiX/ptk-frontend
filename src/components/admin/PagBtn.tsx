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
      style={{
        padding:      '7px 12px',
        fontSize:     'var(--text-sm)',
        background:   disabled ? 'transparent' : 'var(--admin-surface)',
        border:       '1px solid var(--admin-border-ui)',
        borderRadius: 'var(--radius-md)',
        color:        disabled ? 'var(--admin-text-disabled)' : 'var(--admin-text-muted)',
        cursor:       disabled ? 'not-allowed' : 'pointer',
        fontFamily:   'var(--font-sans)',
      }}
    >
      {children}
    </button>
  );
}
