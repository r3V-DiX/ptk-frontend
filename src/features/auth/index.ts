// src/features/auth/index.ts
// Authentication feature — barrel export.
//
// The auth feature owns everything an auth screen needs: the layout
// foundation (this sprint), and — in later sprints — form/feedback
// components, the onboarding flow, and verification screens. Existing
// hooks (hooks/use-auth.ts) and services (services/auth.service.ts)
// keep their direct-path imports and are intentionally not re-exported
// here.

export {
  AuthenticationShell,
  SplitAuthenticationShell,
  CenteredAuthenticationShell,
  AuthContainer,
  AuthPanel,
  AuthBrandPanel,
  AuthContent,
  AuthSection,
  AuthActions,
  AuthFooter,
} from './layouts';

export type { AuthShellMode, AuthLayoutSurfaceProps } from './types';

export { AUTH_COLUMN_CLASS } from './utils';

// FI-A2: the authentication form system (field anatomy + input components).
// buttons/, feedback/, loading/ and providers/ join this export in Parts 2-3.
export * from './components';
