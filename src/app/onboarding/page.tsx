'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { orgService } from '@/features/orgs/services/org.service';
import { orgStore } from '@/lib/store/orgStore';
import {
  Shield, Building2, Users, User, ArrowRight, Check,
  X, ChevronRight, Sparkles, Lock, BarChart3,
} from 'lucide-react';

const WELCOME_FLAG = 'ptk_show_welcome';

function toSlug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
}

// ── Branded left panel ────────────────────────────────────────────────────────

function LeftPanel({ step }: { step: number }) {
  const items = [
    {
      icon: <Building2 size={16} color="#fff" strokeWidth={1.5} />,
      title: 'Your secure workspace',
      desc:  'Isolated environment for all your security work.',
    },
    {
      icon: <Users size={16} color="#fff" strokeWidth={1.5} />,
      title: 'Collaborate with your team',
      desc:  'Invite analysts and share findings in real time.',
    },
    {
      icon: <Sparkles size={16} color="#fff" strokeWidth={1.5} />,
      title: 'AI-powered analysis',
      desc:  'Every scan gets automated triage and remediation steps.',
    },
    {
      icon: <Lock size={16} color="#fff" strokeWidth={1.5} />,
      title: 'Enterprise-grade security',
      desc:  'Role-based access, audit logs, and compliance exports.',
    },
    {
      icon: <BarChart3 size={16} color="#fff" strokeWidth={1.5} />,
      title: 'Risk scoring & trends',
      desc:  'Track your attack surface score over time.',
    },
  ];

  return (
    <div style={{
      flexBasis: '420px', flexShrink: 0,
      background: [
        'radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px)',
        'linear-gradient(135deg, var(--accent-secondary) 0%, var(--accent-primary-hover) 100%)',
      ].join(', '),
      backgroundSize: '24px 24px, 100% 100%',
      display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      padding: '40px 36px', position: 'relative', overflow: 'hidden',
    }}>
      {/* Logo mark */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 8,
          background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Shield size={18} color="#fff" />
        </div>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#fff', letterSpacing: '0.06em', fontFamily: 'var(--font-sans)' }}>
          PENTOOLKIT
        </span>
      </div>

      {/* Main copy */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
        <div>
          <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.1em', color: 'rgba(255,255,255,0.55)', margin: '0 0 10px', fontFamily: 'var(--font-sans)' }}>
            STEP {step + 1} OF 3
          </p>
          <h2 style={{ fontSize: 26, fontWeight: 700, color: '#fff', letterSpacing: '-0.03em', lineHeight: 1.25, margin: 0, fontFamily: 'var(--font-sans)' }}>
            {step === 0 && 'Your workspace,\nyour identity.'}
            {step === 1 && 'How do you\nwork best?'}
            {step === 2 && 'Better together\nfrom day one.'}
          </h2>
        </div>

        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {items.map((item, i) => (
            <li key={i} style={{
              display: 'flex', alignItems: 'flex-start', gap: 12,
              padding: '10px 14px', borderRadius: 10,
              background: 'rgba(255,255,255,0.07)',
              border: '1px solid rgba(255,255,255,0.10)',
              transition: 'all 0.2s',
            }}>
              <div style={{
                width: 30, height: 30, borderRadius: 8, flexShrink: 0,
                background: 'rgba(255,255,255,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {item.icon}
              </div>
              <div>
                <p style={{ margin: '0 0 2px', fontSize: 13, fontWeight: 600, color: '#fff', fontFamily: 'var(--font-sans)' }}>{item.title}</p>
                <p style={{ margin: 0, fontSize: 12, color: 'rgba(255,255,255,0.6)', fontFamily: 'var(--font-sans)' }}>{item.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', fontFamily: 'var(--font-sans)', margin: 0 }}>
        A product by Rivedix Technology Solutions
      </p>
    </div>
  );
}

// ── Step progress bar ─────────────────────────────────────────────────────────

function StepBar({ step }: { step: number }) {
  const steps = ['Workspace', 'Team type', 'Invite'];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 32 }}>
      {steps.map((label, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', flex: i < steps.length - 1 ? 1 : 0 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <div style={{
              width: 28, height: 28, borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: i < step ? 'var(--accent-primary)' : i === step ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
              border: `2px solid ${i <= step ? 'var(--accent-primary)' : 'var(--border-default)'}`,
              fontSize: 11, fontWeight: 700,
              color: i < step ? '#fff' : i === step ? 'var(--accent-primary)' : 'var(--text-muted)',
              transition: 'all 0.25s',
              fontFamily: 'var(--font-sans)',
            }}>
              {i < step ? <Check size={13} strokeWidth={2.5} /> : i + 1}
            </div>
            <span style={{
              fontSize: 10, fontWeight: i === step ? 600 : 400,
              color: i === step ? 'var(--accent-primary)' : i < step ? 'var(--text-secondary)' : 'var(--text-muted)',
              fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap',
              transition: 'color 0.25s',
            }}>
              {label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div style={{
              flex: 1, height: 2, margin: '0 8px', marginBottom: 22,
              background: i < step ? 'var(--accent-primary)' : 'var(--border-default)',
              borderRadius: 1, transition: 'background 0.35s',
            }} />
          )}
        </div>
      ))}
    </div>
  );
}

// ── Styled text input ──────────────────────────────────────────────────────────

function Field({ label, icon, value, onChange, placeholder, hint, autoFocus, disabled, mono }: {
  label: string; icon?: React.ReactNode; value: string;
  onChange: (v: string) => void; placeholder?: string;
  hint?: string; autoFocus?: boolean; disabled?: boolean; mono?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <label style={{ display: 'block', fontSize: 11, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6, fontFamily: 'var(--font-sans)' }}>
        {label}
      </label>
      <div style={{ position: 'relative' }}>
        {icon && (
          <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none', display: 'flex' }}>
            {icon}
          </span>
        )}
        <input
          autoFocus={autoFocus} disabled={disabled}
          value={value} onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={{
            width: '100%', height: 44, boxSizing: 'border-box',
            padding: icon ? '0 12px 0 38px' : '0 12px',
            fontSize: mono ? 13 : 14,
            fontFamily: mono ? 'var(--font-mono, monospace)' : 'var(--font-sans)',
            color: 'var(--text-primary)',
            background: 'var(--bg-primary)',
            border: `1px solid ${focused ? 'var(--accent-primary)' : 'var(--border-default)'}`,
            borderRadius: 'var(--radius-md)',
            outline: 'none',
            boxShadow: focused ? '0 0 0 3px var(--accent-subtle)' : 'none',
            transition: 'border-color 0.15s, box-shadow 0.15s',
            opacity: disabled ? 0.5 : 1,
          }}
        />
      </div>
      {hint && <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '5px 0 0', fontFamily: 'var(--font-sans)' }}>{hint}</p>}
    </div>
  );
}

// ── Invite email row ───────────────────────────────────────────────────────────

function InviteRow({ index, value, onChange, onRemove, canRemove }: {
  index: number; value: string; onChange: (v: string) => void;
  onRemove: () => void; canRemove: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <div style={{ flex: 1, position: 'relative' }}>
        <span style={{
          position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
          fontSize: 11, fontWeight: 600, color: 'var(--text-muted)',
          fontFamily: 'var(--font-sans)', pointerEvents: 'none',
          width: 16, height: 16, borderRadius: '50%',
          background: 'var(--bg-elevated)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {index + 1}
        </span>
        <input
          type="email" value={value} onChange={e => onChange(e.target.value)}
          placeholder={`teammate@company.com`}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={{
            width: '100%', height: 42, boxSizing: 'border-box',
            padding: '0 12px 0 36px',
            borderRadius: 'var(--radius-md)',
            border: `1px solid ${focused ? 'var(--accent-primary)' : 'var(--border-default)'}`,
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)', fontSize: 13,
            outline: 'none', fontFamily: 'var(--font-sans)',
            boxShadow: focused ? '0 0 0 3px var(--accent-subtle)' : 'none',
            transition: 'border-color 0.15s, box-shadow 0.15s',
          }}
        />
      </div>
      {canRemove && (
        <button onClick={onRemove} type="button" style={{
          width: 32, height: 32, borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-default)', background: 'none',
          cursor: 'pointer', color: 'var(--text-muted)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0, transition: 'border-color 0.15s, color 0.15s',
        }}>
          <X size={13} />
        </button>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function OnboardingPage() {
  const router = useRouter();
  const { user, isLoading, isAuthenticated } = useAuth();

  const [step,        setStep]        = useState(0);
  const [orgName,     setOrgName]     = useState('');
  const [slug,        setSlug]        = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [createdOrg,  setCreatedOrg]  = useState<{ id: string } | null>(null);
  const [emails,      setEmails]      = useState(['', '']);
  const [submitting,  setSubmitting]  = useState(false);
  const [error,       setError]       = useState('');

  // Animate step transitions
  const [visible, setVisible] = useState(true);
  const prevStep = useRef(0);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) { router.replace('/login'); return; }
    if (typeof window !== 'undefined' && !sessionStorage.getItem(WELCOME_FLAG)) {
      router.replace('/dashboard');
      return;
    }
    // If the user already belongs to an org (e.g. accepted an invite during
    // OAuth flow), skip the "create workspace" step and go straight to dashboard.
    import('@/lib/store/orgStore').then(({ orgStore }) => {
      if (orgStore.getOrgId()) {
        sessionStorage.removeItem(WELCOME_FLAG);
        router.replace('/dashboard');
      }
    });
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!slugTouched) setSlug(toSlug(orgName));
  }, [orgName, slugTouched]);

  const goToStep = (n: number) => {
    setVisible(false);
    setTimeout(() => { prevStep.current = step; setStep(n); setVisible(true); }, 160);
  };

  const finish = () => {
    sessionStorage.removeItem(WELCOME_FLAG);
    router.replace('/dashboard');
  };

  // Step 0: create org
  const handleCreateOrg = async () => {
    if (!orgName.trim()) { setError('Please enter a workspace name.'); return; }
    setError('');
    setSubmitting(true);
    try {
      const org = await orgService.createOrg({ name: orgName.trim(), slug: slug || toSlug(orgName) });
      orgStore.setOrgId(org.id);
      setCreatedOrg({ id: org.id });
      goToStep(1);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? err?.error?.message ?? 'Failed to create workspace. Please try again.');
    } finally { setSubmitting(false); }
  };

  // Step 1: solo or team
  const handleModeSelect = (mode: 'solo' | 'team') => {
    if (mode === 'solo') { finish(); return; }
    goToStep(2);
  };

  // Step 2: send invites
  const handleInvite = async () => {
    if (!createdOrg) { finish(); return; }
    const valid = emails.filter(e => e.trim() && e.includes('@'));
    if (!valid.length) { finish(); return; }
    setSubmitting(true);
    try {
      await Promise.all(valid.map(email =>
        orgService.inviteMember(createdOrg.id, { email: email.trim(), role: 'analyst' }),
      ));
    } catch { /* best-effort */ } finally {
      setSubmitting(false);
      finish();
    }
  };

  if (isLoading || !isAuthenticated) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)' }}>
        <div style={{ width: 22, height: 22, borderRadius: '50%', border: '2px solid var(--border-strong)', borderTopColor: 'var(--accent-primary)', animation: 'ob-spin 0.7s linear infinite' }} />
        <style>{`@keyframes ob-spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    );
  }

  const firstName = user?.firstName ?? '';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', width: '100%', fontFamily: 'var(--font-sans)' }}>

      {/* Left panel — hidden on mobile */}
      <div className="ob-left"><LeftPanel step={step} /></div>

      {/* Right panel */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        padding: '48px 32px', background: 'var(--bg-primary)', minWidth: 0,
      }}>
        <div style={{ width: '100%', maxWidth: 460 }}>

          {/* Welcome line */}
          <div style={{ marginBottom: 32 }}>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 4px' }}>
              Welcome{firstName ? `, ${firstName}` : ''}! Your account is ready.
            </p>
            <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.03em' }}>
              Set up your workspace
            </h1>
          </div>

          {/* Card */}
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-xl)',
            padding: '36px 36px 32px',
            boxShadow: '0 4px 32px rgba(15,23,42,0.12)',
          }}>
            <StepBar step={step} />

            {/* Error */}
            {error && (
              <div style={{
                marginBottom: 20, padding: '10px 14px',
                background: 'var(--sev-critical-bg)', border: '1px solid var(--sev-critical-border)',
                borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
              }}>
                <span style={{ fontSize: 13, color: 'var(--sev-critical-text)' }}>{error}</span>
                <button onClick={() => setError('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--sev-critical-text)', padding: 0, flexShrink: 0 }}>
                  <X size={13} />
                </button>
              </div>
            )}

            {/* Step content */}
            <div style={{ opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(6px)', transition: 'opacity 0.16s, transform 0.16s' }}>

              {/* ── Step 0: Workspace name ── */}
              {step === 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                  <div>
                    <h2 style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 6px', letterSpacing: '-0.02em' }}>
                      Name your workspace
                    </h2>
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
                      This is the name your team sees — your company or project name works great.
                    </p>
                  </div>

                  <Field
                    label="Workspace name" autoFocus
                    icon={<Building2 size={15} />}
                    value={orgName} onChange={setOrgName}
                    placeholder="Acme Security"
                  />

                  <Field
                    label="URL slug" mono
                    value={slug}
                    onChange={v => { setSlugTouched(true); setSlug(v.toLowerCase().replace(/[^a-z0-9-]/g, '')); }}
                    placeholder="acme-security"
                    hint={`pentoolkit.rkavach.com/${slug || 'your-workspace'}`}
                  />

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 }}>
                    <button onClick={finish} type="button" style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', padding: 0,
                    }}>
                      Skip setup
                    </button>
                    <button
                      onClick={handleCreateOrg} disabled={!orgName.trim() || submitting}
                      style={{
                        height: 42, padding: '0 22px',
                        display: 'inline-flex', alignItems: 'center', gap: 8,
                        borderRadius: 'var(--radius-md)', border: 'none',
                        background: (!orgName.trim() || submitting) ? 'var(--bg-elevated)' : 'var(--accent-primary)',
                        color: (!orgName.trim() || submitting) ? 'var(--text-muted)' : '#fff',
                        fontSize: 14, fontWeight: 600, cursor: (!orgName.trim() || submitting) ? 'not-allowed' : 'pointer',
                        fontFamily: 'var(--font-sans)',
                        transition: 'background 0.15s',
                      }}
                    >
                      {submitting ? (
                        <>
                          <span style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', animation: 'ob-spin 0.7s linear infinite', display: 'inline-block' }} />
                          Creating…
                        </>
                      ) : (
                        <>Continue <ArrowRight size={15} /></>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* ── Step 1: Solo or team ── */}
              {step === 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                  <div>
                    <h2 style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 6px', letterSpacing: '-0.02em' }}>
                      How will you use Pentoolkit?
                    </h2>
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
                      You can always change this or invite people later from settings.
                    </p>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {([
                      {
                        key: 'solo',
                        Icon: User,
                        title: 'Just me',
                        desc: 'Personal use — run scans and review findings on your own.',
                        badge: null,
                      },
                      {
                        key: 'team',
                        Icon: Users,
                        title: 'With a team',
                        desc: 'Collaborate with colleagues, share findings, and assign tasks.',
                        badge: 'Recommended',
                      },
                    ] as const).map(({ key, Icon, title, desc, badge }) => (
                      <button
                        key={key} type="button"
                        onClick={() => handleModeSelect(key)}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 14,
                          padding: '16px 18px', borderRadius: 'var(--radius-lg)',
                          border: '1.5px solid var(--border-default)',
                          background: 'var(--bg-elevated)',
                          cursor: 'pointer', textAlign: 'left', width: '100%',
                          transition: 'border-color 0.15s, background 0.15s',
                          position: 'relative',
                        }}
                        onMouseEnter={e => {
                          (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--accent-primary)';
                          (e.currentTarget as HTMLButtonElement).style.background = 'var(--accent-subtle)';
                        }}
                        onMouseLeave={e => {
                          (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border-default)';
                          (e.currentTarget as HTMLButtonElement).style.background = 'var(--bg-elevated)';
                        }}
                      >
                        <div style={{
                          width: 42, height: 42, borderRadius: 'var(--radius-md)', flexShrink: 0,
                          background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                          <Icon size={17} color="var(--accent-primary)" strokeWidth={1.5} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                            <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{title}</span>
                            {badge && (
                              <span style={{
                                fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 4,
                                background: 'var(--accent-subtle)', color: 'var(--accent-primary-text)',
                                border: '1px solid var(--accent-border)', letterSpacing: '0.04em',
                                fontFamily: 'var(--font-sans)',
                              }}>
                                {badge}
                              </span>
                            )}
                          </div>
                          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.4 }}>{desc}</p>
                        </div>
                        <ChevronRight size={16} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                      </button>
                    ))}
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <button onClick={finish} type="button" style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', padding: 0,
                    }}>
                      Skip for now
                    </button>
                  </div>
                </div>
              )}

              {/* ── Step 2: Invite teammates ── */}
              {step === 2 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                  <div>
                    <h2 style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 6px', letterSpacing: '-0.02em' }}>
                      Invite your teammates
                    </h2>
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
                      They'll receive an email invitation to join your workspace. You can add more people later.
                    </p>
                  </div>

                  {/* Role note */}
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
                    background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
                    borderRadius: 'var(--radius-sm)',
                  }}>
                    <Users size={14} color="var(--accent-primary-text)" strokeWidth={1.5} />
                    <span style={{ fontSize: 12, color: 'var(--accent-primary-text)' }}>
                      Invitees join as <strong>Analyst</strong> — you can change their role after they join.
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {emails.map((email, i) => (
                      <InviteRow
                        key={i} index={i} value={email}
                        onChange={v => setEmails(prev => prev.map((e, j) => j === i ? v : e))}
                        onRemove={() => setEmails(prev => prev.filter((_, j) => j !== i))}
                        canRemove={emails.length > 1}
                      />
                    ))}
                    {emails.length < 5 && (
                      <button
                        type="button" onClick={() => setEmails(prev => [...prev, ''])}
                        style={{
                          background: 'none', border: 'none', cursor: 'pointer',
                          fontSize: 13, color: 'var(--accent-primary)', fontWeight: 500,
                          fontFamily: 'var(--font-sans)', textAlign: 'left', padding: '4px 0',
                        }}
                      >
                        + Add another
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 }}>
                    <button onClick={finish} type="button" style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', padding: 0,
                    }}>
                      Skip for now
                    </button>
                    <button
                      onClick={handleInvite} disabled={submitting}
                      style={{
                        height: 42, padding: '0 22px',
                        display: 'inline-flex', alignItems: 'center', gap: 8,
                        borderRadius: 'var(--radius-md)', border: 'none',
                        background: submitting ? 'var(--bg-elevated)' : 'var(--accent-primary)',
                        color: submitting ? 'var(--text-muted)' : '#fff',
                        fontSize: 14, fontWeight: 600,
                        cursor: submitting ? 'not-allowed' : 'pointer',
                        fontFamily: 'var(--font-sans)', transition: 'background 0.15s',
                      }}
                    >
                      {submitting ? (
                        <>
                          <span style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', animation: 'ob-spin 0.7s linear infinite', display: 'inline-block' }} />
                          Sending…
                        </>
                      ) : (
                        <>Send invites <ArrowRight size={15} /></>
                      )}
                    </button>
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* Footer */}
          <p style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-muted)', marginTop: 20 }}>
            You can always update these settings from your workspace settings.
          </p>
        </div>
      </div>

      <style>{`
        .ob-left { display: flex; }
        @media (max-width: 767px) { .ob-left { display: none !important; } }
        @keyframes ob-spin { to { transform: rotate(360deg) } }
      `}</style>
    </div>
  );
}
