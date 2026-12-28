<script setup lang="ts">
import Button from 'primevue/button'
import Textarea from 'primevue/textarea'
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import ApprovalPath from '../components/ApprovalPath.vue'
import StatusTag from '../components/StatusTag.vue'
import { budgetImpact } from '../domain/budget'
import { formatCents, formatDay, formatMoment } from '../domain/format'
import { budgets } from '../domain/sampleData'
import type { Decision, TimelineEvent } from '../domain/types'
import { canRevise, isWaitingFor, WorkflowError } from '../domain/workflow'
import { useExpenses } from '../stores/expenses'
import NotFoundPage from './NotFoundPage.vue'

const props = defineProps<{ id: string }>()
const store = useExpenses()
const router = useRouter()

const expense = computed(() => {
  const found = store.find(props.id)
  return found && store.canView(found) ? found : undefined
})
const deciding = computed(() => !!expense.value && isWaitingFor(expense.value, store.user.id))
const impact = computed(() =>
  expense.value && deciding.value ? budgetImpact(expense.value, store.expenses, store.people, budgets) : null,
)

const comment = ref('')
const error = ref('')
watch(
  () => [props.id, store.userId],
  () => {
    comment.value = ''
    error.value = ''
  },
)

const actions: Record<TimelineEvent['action'], string> = {
  submitted: 'submitted it',
  resubmitted: 'corrected it and sent it again',
  approved: 'approved it',
  rejected: 'rejected it',
  returned: 'sent it back',
}

function review(decision: Decision) {
  try {
    store.review(props.id, decision, comment.value)
    comment.value = ''
    error.value = ''
  } catch (caught) {
    if (!(caught instanceof WorkflowError)) throw caught
    error.value = caught.message
  }
}
</script>

<template>
  <NotFoundPage v-if="!expense" />
  <template v-else>
    <div class="page-head">
      <div>
        <h1>{{ expense.title }}</h1>
        <p class="muted">
          {{ expense.id }}, {{ expense.category }}, paid by {{ store.nameOf(expense.submittedBy) }} on
          {{ formatDay(expense.date) }}
        </p>
      </div>
      <div class="total">
        <span>{{ formatCents(expense.amountCents) }}</span>
        <StatusTag :status="expense.status" />
      </div>
    </div>

    <div class="columns">
      <div class="stack">
        <section v-if="deciding" class="card" aria-labelledby="decide-heading">
          <h2 id="decide-heading">Your decision</h2>
          <p v-if="impact" :class="['impact', { over: impact.leftAfterCents < 0 }]">
            {{ impact.team }} has {{ formatCents(impact.budgetCents) }} for the month, with
            {{ formatCents(impact.approvedCents) }} approved so far.
            <strong v-if="impact.leftAfterCents < 0">
              This expense would go {{ formatCents(-impact.leftAfterCents) }} over.
            </strong>
            <strong v-else>This expense would leave {{ formatCents(impact.leftAfterCents) }}.</strong>
          </p>
          <div class="field">
            <label for="comment">Comment</label>
            <Textarea id="comment" v-model="comment" rows="2" :invalid="!!error" fluid />
            <small v-if="error" class="error" role="alert">{{ error }}</small>
            <small v-else class="muted">Needed when you send back or reject.</small>
          </div>
          <div class="actions">
            <Button label="Approve" @click="review('approved')" />
            <Button label="Send back" severity="secondary" @click="review('returned')" />
            <Button label="Reject" severity="danger" variant="outlined" @click="review('rejected')" />
          </div>
        </section>

        <section v-if="canRevise(expense, store.user.id)" class="card">
          <h2>This was sent back to you</h2>
          <p>Read the comment below, correct the expense and send it again.</p>
          <div class="actions">
            <Button label="Correct expense" @click="router.push(`/expenses/${id}/edit`)" />
          </div>
        </section>

        <section class="card" aria-labelledby="timeline-heading">
          <h2 id="timeline-heading">What happened</h2>
          <ol class="timeline">
            <li v-for="(event, index) in expense.timeline" :key="index">
              <p>
                <strong>{{ store.nameOf(event.personId) }}</strong> {{ actions[event.action] }}
              </p>
              <blockquote v-if="event.comment">{{ event.comment }}</blockquote>
              <time class="muted" :datetime="event.at">{{ formatMoment(event.at) }}</time>
            </li>
          </ol>
        </section>
      </div>

      <aside class="card">
        <h2>Approvals</h2>
        <ApprovalPath :steps="expense.steps" :active="expense.status === 'pending'" />
      </aside>
    </div>
  </template>
</template>
