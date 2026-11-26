// src/features/targets/components/useOwnershipReducer.ts
// Strict state machine reducer for OwnershipVerificationPanel.
// Eliminates impossible states and provides atomic state transitions.

import type { VerificationStatusResponse, ChallengeType } from '../services/targets.service';
import type { ChallengeHistoryItem } from '../services/targets.ownership-history';
import { translateHttpError } from './HttpFileVerificationMethod';

export interface OwnershipPanelState {
  status: VerificationStatusResponse | null;
  loading: boolean;
  working: boolean;
  error: string | null;
  message: string | null;
  showErrorDialog: boolean;
  showRevokeConfirm: boolean;
  revoking: boolean;
  switchPendingTo: ChallengeType | null;
  history: ChallengeHistoryItem[];
  historyLoading: boolean;
  lastCheckedAt: Date | null;
}

export function createInitialOwnershipState(initialStatus?: VerificationStatusResponse | null): OwnershipPanelState {
  return {
    status: initialStatus ?? null,
    loading: !initialStatus,
    working: false,
    error: null,
    message: null,
    showErrorDialog: false,
    showRevokeConfirm: false,
    revoking: false,
    switchPendingTo: null,
    history: [],
    historyLoading: false,
    lastCheckedAt: null,
  };
}

export function translateDnsError(raw: string): string {
  const m = raw.toLowerCase();
  if (m.includes('expired')) return 'This challenge has expired. Create a new one below.';
  if (m.includes('maximum') || m.includes('exhausted')) return 'Maximum verification attempts reached. Create a new challenge.';
  if (m.includes('revoked') || m.includes('not in pending')) return 'This challenge is no longer active. Create a new one.';
  if (m.includes('no matching') || m.includes('no matching txt'))
    return 'No matching DNS TXT record was found. Check that the record is correctly configured and allow a few minutes for DNS propagation.';
  if (m.includes('dns') && m.includes('failed'))
    return 'DNS TXT lookup failed. The record may not have propagated yet — DNS changes can take up to 10 minutes.';
  if (!m.includes('traceback') && !m.includes('at line') && raw.length < 200) return raw;
  return 'DNS verification failed. Check that the TXT record is correctly configured and try again.';
}

export function translateError(msg: string, type: ChallengeType): string {
  return type === 'HTTP_WELL_KNOWN' ? translateHttpError(msg) : translateDnsError(msg);
}

export type OwnershipAction =
  | { type: 'SET_STATUS'; payload: VerificationStatusResponse | null }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_WORKING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_MESSAGE'; payload: string | null }
  | { type: 'SET_SHOW_ERROR_DIALOG'; payload: boolean }
  | { type: 'SET_SHOW_REVOKE_CONFIRM'; payload: boolean }
  | { type: 'SET_REVOKING'; payload: boolean }
  | { type: 'SET_SWITCH_PENDING_TO'; payload: ChallengeType | null }
  | { type: 'SET_HISTORY'; payload: ChallengeHistoryItem[] }
  | { type: 'SET_HISTORY_LOADING'; payload: boolean }
  | { type: 'SET_LAST_CHECKED_AT'; payload: Date | null }
  // Atomic compound transitions
  | { type: 'START_CREATE_CHALLENGE' }
  | { type: 'CREATE_CHALLENGE_SUCCESS'; payload: VerificationStatusResponse }
  | { type: 'CREATE_CHALLENGE_FAILED'; payload: string }
  | { type: 'START_VERIFICATION' }
  | { type: 'VERIFICATION_SUCCESS'; payload: { status: VerificationStatusResponse; message: string } }
  | { type: 'VERIFICATION_FAILED'; payload: string }
  | { type: 'START_REVOCATION' }
  | { type: 'REVOCATION_SUCCESS'; payload: string }
  | { type: 'REVOCATION_FAILED'; payload: string }
  | { type: 'RESET_STATE' };

export function ownershipReducer(state: OwnershipPanelState, action: OwnershipAction): OwnershipPanelState {
  switch (action.type) {
    case 'SET_STATUS':
      return { ...state, status: action.payload };

    case 'SET_LOADING':
      return { ...state, loading: action.payload };

    case 'SET_WORKING':
      return { ...state, working: action.payload };

    case 'SET_ERROR':
      return { ...state, error: action.payload };

    case 'SET_MESSAGE':
      return { ...state, message: action.payload };

    case 'SET_SHOW_ERROR_DIALOG':
      return { ...state, showErrorDialog: action.payload };

    case 'SET_SHOW_REVOKE_CONFIRM':
      return { ...state, showRevokeConfirm: action.payload };

    case 'SET_REVOKING':
      return { ...state, revoking: action.payload };

    case 'SET_SWITCH_PENDING_TO':
      return { ...state, switchPendingTo: action.payload };

    case 'SET_HISTORY':
      return { ...state, history: action.payload };

    case 'SET_HISTORY_LOADING':
      return { ...state, historyLoading: action.payload };

    case 'SET_LAST_CHECKED_AT':
      return { ...state, lastCheckedAt: action.payload };

    case 'START_CREATE_CHALLENGE':
      return {
        ...state,
        working: true,
        error: null,
        message: null,
        switchPendingTo: null,
        showErrorDialog: false,
      };

    case 'CREATE_CHALLENGE_SUCCESS':
      return {
        ...state,
        working: false,
        status: action.payload,
        error: null,
      };

    case 'CREATE_CHALLENGE_FAILED':
      return {
        ...state,
        working: false,
        error: action.payload,
      };

    case 'START_VERIFICATION':
      return {
        ...state,
        working: true,
        error: null,
        message: null,
        showErrorDialog: false,
      };

    case 'VERIFICATION_SUCCESS':
      return {
        ...state,
        working: false,
        status: action.payload.status,
        message: action.payload.message,
        error: null,
        showErrorDialog: false,
      };

    case 'VERIFICATION_FAILED':
      return {
        ...state,
        working: false,
        error: action.payload,
        showErrorDialog: true,
      };

    case 'START_REVOCATION':
      return {
        ...state,
        revoking: true,
        error: null,
        message: null,
      };

    case 'REVOCATION_SUCCESS':
      return {
        ...state,
        revoking: false,
        showRevokeConfirm: false,
        message: action.payload,
        error: null,
      };

    case 'REVOCATION_FAILED':
      return {
        ...state,
        revoking: false,
        error: action.payload,
      };

    case 'RESET_STATE':
      return {
        ...state,
        loading: false,
        working: false,
        revoking: false,
        error: null,
        message: null,
        showErrorDialog: false,
        showRevokeConfirm: false,
        switchPendingTo: null,
      };

    default:
      return state;
  }
}
