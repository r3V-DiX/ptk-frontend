'use client';

import { useState } from 'react';
import { Plus, Users, HelpCircle, ExternalLink } from 'lucide-react';
import { CreateOrgModal } from './CreateOrgModal';

/**
 * PersonalEmptyState — shared empty state for personal users (no org membership).
 * Used by Targets list, Findings list, Scans list, and can be composed elsewhere.
 *
 * Props:
 *   - title: main heading (e.g., "No targets yet")
 *   - description: sub-text explaining why empty
 *   - ctaLabel: primary button label (e.g., "Create organization")
 *   - onCreateOrg: called when user creates an org via the modal
 *   - secondaryCta?: optional secondary action (e.g., "Learn more")
 *   - secondaryHref?: URL for secondary action
 *   - icon?: lucide icon to show above title
 *   - showHelpLink?: show "How organizations work" link
 */
interface PersonalEmptyStateProps {
  title: string;
  description: string;
  ctaLabel: string;
  onCreateOrg?: (orgId: string) => void;
  onAction?: () => void;
  actionHref?: string;
  secondaryCta?: string;
  secondaryHref?: string;
  icon?: React.ReactNode;
  showHelpLink?: boolean;
}

export function PersonalEmptyState({
  title,
  description,
  ctaLabel,
  onCreateOrg,
  onAction,
  actionHref,
  secondaryCta,
  secondaryHref,
  icon: Icon = <Users size={48} style={{ color: 'var(--text-muted)' }} />,
  showHelpLink = true,
}: PersonalEmptyStateProps) {
  const [showModal, setShowModal] = useState(false);

  const handleCreated = (orgId: string) => {
    setShowModal(false);
    if (onCreateOrg) onCreateOrg(orgId);
  };

  const handlePrimaryClick = () => {
    if (onAction) {
      onAction();
    } else if (onCreateOrg) {
      setShowModal(true);
    }
  };

  return (
    <div
      style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        padding: '48px 24px', textAlign: 'center',
        background: 'var(--bg-card)', border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-xl)',
      }}
    >
      <div style={{ marginBottom: 16 }}>{Icon}</div>

      <h3 style={{
        margin: '0 0 8px', fontSize: 18, fontWeight: 600, color: 'var(--text-primary)',
      }}>
        {title}
      </h3>

      <p style={{
        margin: '0 0 24px', fontSize: 14, color: 'var(--text-secondary)', maxWidth: 360, lineHeight: 1.5,
      }}>
        {description}
      </p>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        {actionHref ? (
          <a
            href={actionHref}
            style={{
              padding: '10px 20px', fontSize: 13, fontWeight: 500, borderRadius: 'var(--radius-md)',
              border: 'none', background: 'var(--accent-primary)', color: 'var(--text-inverse)',
              cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none',
            }}
          >
            <Plus size={14} />
            {ctaLabel}
          </a>
        ) : (
          <button
            onClick={handlePrimaryClick}
            style={{
              padding: '10px 20px', fontSize: 13, fontWeight: 500, borderRadius: 'var(--radius-md)',
              border: 'none', background: 'var(--accent-primary)', color: 'var(--text-inverse)',
              cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6,
            }}
          >
            <Plus size={14} />
            {ctaLabel}
          </button>
        )}

        {secondaryCta && secondaryHref && (
          <a
            href={secondaryHref}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              padding: '10px 20px', fontSize: 13, fontWeight: 500, borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-default)', background: 'none',
              color: 'var(--text-secondary)', textDecoration: 'none',
              display: 'inline-flex', alignItems: 'center', gap: 6,
            }}
          >
            {secondaryCta}
            <ExternalLink size={12} />
          </a>
        )}
      </div>

      {showHelpLink && (
        <p style={{ margin: '20px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
          <HelpCircle size={12} style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: 4 }} />
          <a href="https://docs.rivedix.com/organizations" target="_blank" rel="noopener noreferrer"
             style={{ color: 'var(--accent-primary)', textDecoration: 'none' }}>
            How organizations work
          </a>
        </p>
      )}

      {showModal && (
        <CreateOrgModal
          onClose={() => setShowModal(false)}
          onCreated={handleCreated}
        />
      )}
    </div>
  );
}

export default PersonalEmptyState;