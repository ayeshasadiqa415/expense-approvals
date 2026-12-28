import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { toDay } from '../domain/format'
import { planSteps } from '../domain/policy'
import { createSampleExpenses, defaultPolicy, people } from '../domain/sampleData'
import type { Decision, Expense, ExpenseDraft, Policy } from '../domain/types'
import { decide, findDraftProblems, isWaitingFor, resubmit, submit, WorkflowError } from '../domain/workflow'

const STORAGE_KEY = 'expense-approvals/v1'

interface Saved {
  expenses: Expense[]
  policy: Policy
  userId: string
}

function load(): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    return Array.isArray(saved?.expenses) && saved.policy && saved.userId ? saved : null
  } catch {
    return null
  }
}

export const useExpenses = defineStore('expenses', () => {
  const saved = load()
  const expenses = ref<Expense[]>(saved?.expenses ?? createSampleExpenses())
  const policy = ref<Policy>(saved?.policy ?? structuredClone(defaultPolicy))
  /** The person the demo is being used as. A real app would take this from the sign-in. */
  const userId = ref(saved?.userId ?? 'lena')

  const user = computed(() => people.find((person) => person.id === userId.value) ?? people[0]!)
  const mine = computed(() => expenses.value.filter((expense) => expense.submittedBy === user.value.id))
  const waitingForMe = computed(() => expenses.value.filter((expense) => isWaitingFor(expense, user.value.id)))
  const canEditPolicy = computed(() => user.value.role === 'finance')

  const nameOf = (personId: string) => people.find((person) => person.id === personId)?.name ?? 'Unknown person'
  const find = (id: string) => expenses.value.find((expense) => expense.id === id)
  const planFor = (draft: Pick<ExpenseDraft, 'amountCents' | 'category'>) =>
    planSteps(draft, user.value, people, policy.value)

  /** Only the owner and the people asked to approve an expense may open it. */
  const canView = (expense: Expense) =>
    expense.submittedBy === user.value.id || expense.steps.some((step) => step.approverId === user.value.id)

  function checkDraft(draft: ExpenseDraft) {
    const [problem] = Object.values(findDraftProblems(draft, toDay(new Date())))
    if (problem) throw new WorkflowError(problem)
  }

  function replace(next: Expense) {
    expenses.value = expenses.value.map((expense) => (expense.id === next.id ? next : expense))
  }

  function require(id: string): Expense {
    const expense = find(id)
    if (!expense) throw new WorkflowError(`There is no expense ${id}.`)
    return expense
  }

  function create(draft: ExpenseDraft): string {
    checkDraft(draft)
    const highest = Math.max(1000, ...expenses.value.map((expense) => Number(expense.id.slice(2))))
    const id = `E-${highest + 1}`
    expenses.value = [...expenses.value, submit(id, draft, user.value.id, planFor(draft), new Date().toISOString())]
    return id
  }

  function revise(id: string, draft: ExpenseDraft) {
    checkDraft(draft)
    replace(resubmit(require(id), user.value.id, draft, planFor(draft), new Date().toISOString()))
  }

  function review(id: string, decision: Decision, comment: string) {
    replace(decide(require(id), user.value.id, decision, comment, new Date().toISOString()))
  }

  function savePolicy(next: Policy) {
    if (!canEditPolicy.value) throw new WorkflowError('Only finance can change the policy.')
    policy.value = next
  }

  function resetDemo() {
    expenses.value = createSampleExpenses()
    policy.value = structuredClone(defaultPolicy)
  }

  watch(
    [expenses, policy, userId],
    () => {
      const state: Saved = { expenses: expenses.value, policy: policy.value, userId: userId.value }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      } catch {
        // Without storage the demo still works until the page is closed.
      }
    },
    { flush: 'sync' },
  )

  return {
    expenses,
    policy,
    userId,
    user,
    people,
    mine,
    waitingForMe,
    canEditPolicy,
    nameOf,
    find,
    planFor,
    canView,
    create,
    revise,
    review,
    savePolicy,
    resetDemo,
  }
})
