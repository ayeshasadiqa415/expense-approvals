import { budgetImpact } from './budget'
import { findPolicyProblem, planSteps } from './policy'
import { createSampleExpenses, defaultPolicy, people } from './sampleData'
import type { Expense, ExpenseDraft } from './types'
import { currentStep, decide, findDraftProblems, resubmit, submit, WorkflowError } from './workflow'

const at = '2026-01-15T10:00:00.000Z'
const person = (id: string) => people.find((candidate) => candidate.id === id)!
const approvers = (submitter: string, amountCents: number, category: ExpenseDraft['category'] = 'Travel') =>
  planSteps({ amountCents, category }, person(submitter), people, defaultPolicy).map((step) => step.approverId)

const draft: ExpenseDraft = { title: 'Desk', category: 'Equipment', amountCents: 60_000, date: '2026-01-14' }
const newExpense = (patch: Partial<ExpenseDraft> = {}, id = 'E-1'): Expense => {
  const next = { ...draft, ...patch }
  return submit(id, next, 'lena', planSteps(next, person('lena'), people, defaultPolicy), at)
}

describe('planSteps', () => {
  it('adds approvers exactly at each limit', () => {
    expect(approvers('lena', 49_999)).toEqual(['omar'])
    expect(approvers('lena', 50_000)).toEqual(['omar', 'priya'])
    expect(approvers('lena', 499_999)).toEqual(['omar', 'priya'])
    expect(approvers('lena', 500_000)).toEqual(['omar', 'priya', 'ingrid'])
  })

  it('always asks finance about the listed categories', () => {
    expect(approvers('lena', 100, 'Software')).toEqual(['omar', 'priya'])
  })

  it('never asks people about their own expense, or asks anyone twice', () => {
    for (const { id } of people) {
      for (const amount of [100, 50_000, 900_000]) {
        const result = approvers(id, amount, 'Software')
        expect(result).not.toContain(id)
        expect(new Set(result).size).toBe(result.length)
        expect(result.length).toBeGreaterThan(0)
      }
    }
  })
})

describe('workflow', () => {
  it('is approved only after every step agrees', () => {
    const first = decide(newExpense(), 'omar', 'approved', '', at)
    expect(first.status).toBe('pending')
    expect(currentStep(first)?.approverId).toBe('priya')
    expect(decide(first, 'priya', 'approved', '', at).status).toBe('approved')
  })

  it('refuses decisions out of turn', () => {
    expect(() => decide(newExpense(), 'priya', 'approved', '', at)).toThrow(WorkflowError)
    expect(() => decide(newExpense(), 'lena', 'approved', '', at)).toThrow(WorkflowError)
  })

  it('refuses a second decision on a closed expense', () => {
    const rejected = decide(newExpense(), 'omar', 'rejected', 'No', at)
    expect(() => decide(rejected, 'omar', 'approved', '', at)).toThrow(WorkflowError)
  })

  it('needs a comment to reject or send back', () => {
    expect(() => decide(newExpense(), 'omar', 'rejected', '  ', at)).toThrow('comment')
    expect(() => decide(newExpense(), 'omar', 'returned', '', at)).toThrow('comment')
  })

  it('starts again from the first step after a correction', () => {
    const once = decide(newExpense(), 'omar', 'approved', '', at)
    const returned = decide(once, 'priya', 'returned', 'Wrong amount', at)
    const steps = planSteps({ ...draft, amountCents: 100 }, person('lena'), people, defaultPolicy)
    const again = resubmit(returned, 'lena', { ...draft, amountCents: 100 }, steps, at)
    expect(again.status).toBe('pending')
    expect(again.steps.map((step) => step.decision)).toEqual([null])
    expect(again.timeline).toHaveLength(4)
    expect(() => resubmit(returned, 'jonas', draft, steps, at)).toThrow(WorkflowError)
  })
})

it('checks a draft', () => {
  expect(findDraftProblems(draft, '2026-01-14')).toEqual({})
  expect(
    Object.keys(findDraftProblems({ ...draft, title: ' ', amountCents: 0, date: '2026-01-15' }, '2026-01-14')),
  ).toEqual(['title', 'amountCents', 'date'])
})

it('checks a policy', () => {
  expect(findPolicyProblem(defaultPolicy)).toBeNull()
  expect(findPolicyProblem({ ...defaultPolicy, directorFromCents: 100 })).toContain('director')
})

it('counts only approved expenses of the same team and month against the budget', () => {
  const approved = (patch: Partial<ExpenseDraft>, id: string): Expense => ({
    ...newExpense(patch, id),
    status: 'approved',
  })
  const expenses = [
    approved({ amountCents: 30_000 }, 'E-2'),
    approved({ amountCents: 99_000, date: '2025-12-31' }, 'E-3'),
    newExpense({ amountCents: 77_000 }, 'E-4'),
    { ...approved({ amountCents: 55_000 }, 'E-5'), submittedBy: 'priya' },
  ]
  expect(budgetImpact(newExpense(), expenses, people, { Design: 80_000 })).toMatchObject({
    approvedCents: 30_000,
    leftAfterCents: -10_000,
  })
})

it('builds sample data that covers every status', () => {
  const statuses = new Set(createSampleExpenses().map((expense) => expense.status))
  expect(statuses).toEqual(new Set(['pending', 'approved', 'rejected', 'returned']))
})
