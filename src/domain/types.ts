export type Role = 'employee' | 'manager' | 'finance' | 'director'

export interface Person {
  id: string
  name: string
  role: Role
  team: string
  managerId: string | null
}

export const CATEGORIES = ['Travel', 'Meals', 'Software', 'Equipment', 'Training'] as const
export type Category = (typeof CATEGORIES)[number]

export interface Policy {
  /** From this amount on, finance has to agree as well. */
  financeFromCents: number
  /** From this amount on, the director has to agree as well. */
  directorFromCents: number
  /** Categories that finance checks whatever the amount. */
  financeCategories: Category[]
}

export type Decision = 'approved' | 'rejected' | 'returned'
export type Status = 'pending' | Decision

export interface Step {
  approverId: string
  why: string
  decision: Decision | null
}

export interface TimelineEvent {
  at: string
  personId: string
  action: 'submitted' | 'resubmitted' | Decision
  comment: string
}

/** The part of an expense that its owner fills in. */
export interface ExpenseDraft {
  title: string
  category: Category
  /** Money is kept in whole cents so that sums stay exact. */
  amountCents: number
  /** The day the money was spent, as YYYY-MM-DD. */
  date: string
}

export interface Expense extends ExpenseDraft {
  id: string
  submittedBy: string
  status: Status
  /** Fixed on submission, so a later policy change does not alter requests already under way. */
  steps: Step[]
  timeline: TimelineEvent[]
}
