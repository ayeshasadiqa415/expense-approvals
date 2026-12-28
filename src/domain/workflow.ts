import type { Decision, Expense, ExpenseDraft, Step } from './types'

export class WorkflowError extends Error {}

export function currentStep(expense: Expense): Step | undefined {
  if (expense.status !== 'pending') return undefined
  return expense.steps.find((step) => step.decision === null)
}

export const isWaitingFor = (expense: Expense, personId: string) => currentStep(expense)?.approverId === personId

export const canRevise = (expense: Expense, personId: string) =>
  expense.status === 'returned' && expense.submittedBy === personId

export function findDraftProblems(draft: ExpenseDraft, today: string): Partial<Record<keyof ExpenseDraft, string>> {
  const problems: Partial<Record<keyof ExpenseDraft, string>> = {}
  if (!draft.title.trim()) problems.title = 'Say what the money was for.'
  if (!Number.isSafeInteger(draft.amountCents) || draft.amountCents <= 0) {
    problems.amountCents = 'Enter an amount above zero.'
  }
  if (!draft.date) problems.date = 'Pick the day you paid.'
  else if (draft.date > today) problems.date = 'The date cannot be in the future.'
  return problems
}

export function submit(id: string, draft: ExpenseDraft, submittedBy: string, steps: Step[], at: string): Expense {
  return {
    ...draft,
    id,
    submittedBy,
    status: 'pending',
    steps,
    timeline: [{ at, personId: submittedBy, action: 'submitted', comment: '' }],
  }
}

/** Records one approver's decision. The expense is approved once every step has agreed. */
export function decide(expense: Expense, personId: string, decision: Decision, comment: string, at: string): Expense {
  const step = currentStep(expense)
  if (step?.approverId !== personId) throw new WorkflowError('This expense is not waiting for your decision.')
  if (decision !== 'approved' && !comment.trim()) {
    throw new WorkflowError('Add a comment so the other person knows what to do.')
  }

  const steps = expense.steps.map((candidate) => (candidate === step ? { ...candidate, decision } : candidate))
  const moreToCome = decision === 'approved' && steps.some((candidate) => candidate.decision === null)

  return {
    ...expense,
    steps,
    status: moreToCome ? 'pending' : decision,
    timeline: [...expense.timeline, { at, personId, action: decision, comment: comment.trim() }],
  }
}

/** Sends a returned expense round again from the first step, because its contents may have changed. */
export function resubmit(expense: Expense, personId: string, draft: ExpenseDraft, steps: Step[], at: string): Expense {
  if (!canRevise(expense, personId)) throw new WorkflowError('Only the owner can change an expense that was sent back.')
  return {
    ...expense,
    ...draft,
    steps,
    status: 'pending',
    timeline: [...expense.timeline, { at, personId, action: 'resubmitted', comment: '' }],
  }
}
