import type { PermissionKey, WorkflowState } from '@/lib/types';

export const ALLOWED_WORKFLOW_TRANSITIONS: Record<WorkflowState, WorkflowState[]> = {
  draft: ['research', 'editorial_review', 'archived'],
  research: ['draft', 'editorial_review', 'archived'],
  editorial_review: ['approved', 'needs_correction', 'rejected', 'research'],
  needs_correction: ['research', 'editorial_review', 'archived'],
  approved: ['published', 'needs_correction', 'archived'],
  published: ['needs_correction', 'archived', 'withdrawn'],
  rejected: ['draft', 'archived'],
  archived: ['draft'],
  withdrawn: ['draft'],
};

const TRANSITION_REQUIRED_PERMISSION: Partial<Record<WorkflowState, PermissionKey>> = {
  editorial_review: 'cases:write',
  approved: 'cases:review',
  published: 'cases:publish',
  withdrawn: 'cases:publish',
  archived: 'cases:publish',
};

export function canTransitionWorkflow(
  from: WorkflowState,
  to: WorkflowState,
  actorPermissions: readonly PermissionKey[],
): { allowed: true } | { allowed: false; reason: string } {
  const validTargets = ALLOWED_WORKFLOW_TRANSITIONS[from] ?? [];
  if (!validTargets.includes(to)) {
    return { allowed: false, reason: `Transition from '${from}' to '${to}' is not permitted by the editorial state machine.` };
  }
  const required = TRANSITION_REQUIRED_PERMISSION[to];
  if (required && !actorPermissions.includes(required)) {
    return { allowed: false, reason: `Missing required permission '${required}' to transition to '${to}'.` };
  }
  return { allowed: true };
}
