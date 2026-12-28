import type { ExpenseDraft, Person, Policy, Step } from './types'

/**
 * Works out who has to approve an expense, in order.
 *
 * Nobody approves their own expense and nobody is asked twice. Where the usual
 * approver is the person who submitted it, their manager steps in.
 */
export function planSteps(
  expense: Pick<ExpenseDraft, 'amountCents' | 'category'>,
  submitter: Person,
  people: Person[],
  policy: Policy,
): Step[] {
  const byRole = (role: Person['role']) => people.find((person) => person.role === role)
  const byId = (id: string | null) => people.find((person) => person.id === id)
  const steps: Step[] = []

  const add = (person: Person | undefined, why: string) => {
    const approver = person?.id === submitter.id ? byId(person.managerId) : person
    if (!approver || steps.some((step) => step.approverId === approver.id)) return
    steps.push({ approverId: approver.id, why, decision: null })
  }

  add(byId(submitter.managerId), 'Line manager')

  if (policy.financeCategories.includes(expense.category)) add(byRole('finance'), `Checks all ${expense.category}`)
  else if (expense.amountCents >= policy.financeFromCents) add(byRole('finance'), 'Large amount')

  if (expense.amountCents >= policy.directorFromCents) add(byRole('director'), 'Very large amount')

  // Someone at the top has no manager, so finance looks at even their small expenses.
  if (steps.length === 0) add(byRole('finance'), 'Independent check')

  return steps
}

export function findPolicyProblem(policy: Policy): string | null {
  if (policy.financeFromCents <= 0 || policy.directorFromCents <= 0) return 'Both limits have to be above zero.'
  if (policy.directorFromCents < policy.financeFromCents) {
    return 'The director limit cannot be lower than the finance limit.'
  }
  return null
}
