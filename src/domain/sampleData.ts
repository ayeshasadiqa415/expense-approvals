import { toDay } from './format'
import { planSteps } from './policy'
import type { Decision, Expense, ExpenseDraft, Person, Policy } from './types'
import { decide, submit } from './workflow'

export const people: Person[] = [
  { id: 'lena', name: 'Lena Vogt', role: 'employee', team: 'Design', managerId: 'omar' },
  { id: 'jonas', name: 'Jonas Reiter', role: 'employee', team: 'Design', managerId: 'omar' },
  { id: 'omar', name: 'Omar Haddad', role: 'manager', team: 'Design', managerId: 'ingrid' },
  { id: 'priya', name: 'Priya Nair', role: 'finance', team: 'Finance', managerId: 'ingrid' },
  { id: 'ingrid', name: 'Ingrid Solberg', role: 'director', team: 'Management', managerId: null },
]

/** Monthly budget of each team, in cents. */
export const budgets: Record<string, number> = { Design: 400_000, Finance: 200_000, Management: 500_000 }

export const defaultPolicy: Policy = {
  financeFromCents: 50_000,
  directorFromCents: 500_000,
  financeCategories: ['Software'],
}

type Sample = [draft: Omit<ExpenseDraft, 'date'>, daysAgo: number, submitter: string, decisions: [Decision, string][]]

const samples: Sample[] = [
  [{ title: 'Train to the Hamburg workshop', category: 'Travel', amountCents: 13_890 }, 9, 'lena', [['approved', '']]],
  [{ title: 'Team lunch after the release', category: 'Meals', amountCents: 18_640 }, 7, 'jonas', [['approved', '']]],
  [
    { title: 'Standing desk', category: 'Equipment', amountCents: 64_900 },
    6,
    'lena',
    [['approved', 'Agreed in our last talk.']],
  ],
  [
    { title: 'Taxi from the airport', category: 'Travel', amountCents: 5_420 },
    5,
    'lena',
    [['returned', 'Please add which trip this was for.']],
  ],
  [{ title: 'Prototyping tool, yearly licence', category: 'Software', amountCents: 14_400 }, 4, 'jonas', []],
  [{ title: 'Accessibility conference ticket', category: 'Training', amountCents: 42_000 }, 3, 'lena', []],
  [{ title: 'New camera set for product photos', category: 'Equipment', amountCents: 529_000 }, 2, 'jonas', []],
  [
    { title: 'Second monitor for home', category: 'Equipment', amountCents: 38_900 },
    8,
    'jonas',
    [['rejected', 'We cover one monitor per person.']],
  ],
]

export function createSampleExpenses(now = new Date()): Expense[] {
  return samples.map(([draft, daysAgo, submitterId, decisions], index) => {
    const at = new Date(now)
    at.setDate(at.getDate() - daysAgo)
    const submitter = people.find((person) => person.id === submitterId)!
    const steps = planSteps(draft, submitter, people, defaultPolicy)
    const expense = submit(`E-${1001 + index}`, { ...draft, date: toDay(at) }, submitterId, steps, at.toISOString())

    return decisions.reduce((current, [decision, comment], step) => {
      const decidedAt = new Date(at.getTime() + (step + 1) * 3 * 60 * 60 * 1000)
      return decide(current, current.steps[step]!.approverId, decision, comment, decidedAt.toISOString())
    }, expense)
  })
}
