import type { Expense, Person } from './types'

export interface BudgetImpact {
  team: string
  budgetCents: number
  /** Already approved for the team in the month of this expense. */
  approvedCents: number
  /** What is left once this expense is counted. Negative when over budget. */
  leftAfterCents: number
}

export function budgetImpact(
  expense: Expense,
  expenses: Expense[],
  people: Person[],
  budgets: Record<string, number>,
): BudgetImpact | null {
  const teamOf = (personId: string) => people.find((person) => person.id === personId)?.team
  const team = teamOf(expense.submittedBy)
  const budgetCents = team === undefined ? undefined : budgets[team]
  if (team === undefined || budgetCents === undefined) return null

  const month = expense.date.slice(0, 7)
  const approvedCents = expenses
    .filter(
      (other) =>
        other.id !== expense.id &&
        other.status === 'approved' &&
        other.date.startsWith(month) &&
        teamOf(other.submittedBy) === team,
    )
    .reduce((sum, other) => sum + other.amountCents, 0)

  return { team, budgetCents, approvedCents, leftAfterCents: budgetCents - approvedCents - expense.amountCents }
}
