<script setup lang="ts">
import Button from 'primevue/button'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import ApprovalPath from '../components/ApprovalPath.vue'
import { toDay } from '../domain/format'
import { CATEGORIES, type ExpenseDraft } from '../domain/types'
import { canRevise, findDraftProblems } from '../domain/workflow'
import { useExpenses } from '../stores/expenses'
import NotFoundPage from './NotFoundPage.vue'

/** With an id the form corrects an expense that was sent back; without one it creates a new expense. */
const props = defineProps<{ id?: string }>()

const store = useExpenses()
const router = useRouter()
const today = toDay(new Date())

const existing = props.id ? store.find(props.id) : undefined
const allowed = computed(() => !props.id || (existing !== undefined && canRevise(existing, store.user.id)))

const form = reactive({
  title: existing?.title ?? '',
  category: existing?.category ?? CATEGORIES[0],
  amount: existing ? existing.amountCents / 100 : null,
  date: existing?.date ?? today,
})
const draft = computed<ExpenseDraft>(() => ({
  title: form.title.trim(),
  category: form.category,
  amountCents: Math.round((form.amount ?? 0) * 100),
  date: form.date,
}))

const tried = ref(false)
const problems = computed(() => findDraftProblems(draft.value, today))
const shown = computed(() => (tried.value ? problems.value : {}))
const steps = computed(() => store.planFor(draft.value))

function send() {
  tried.value = true
  if (Object.keys(problems.value).length > 0) return
  let id = props.id
  if (id) store.revise(id, draft.value)
  else id = store.create(draft.value)
  router.push(`/expenses/${id}`)
}
</script>

<template>
  <NotFoundPage v-if="!allowed" />
  <template v-else>
    <div class="page-head">
      <h1>{{ id ? 'Correct expense' : 'New expense' }}</h1>
    </div>
    <form class="columns" novalidate @submit.prevent="send">
      <div class="card fields">
        <div class="field wide">
          <label for="title">What was it for?</label>
          <InputText id="title" v-model="form.title" :invalid="!!shown.title" aria-describedby="title-error" fluid />
          <small v-if="shown.title" id="title-error" class="error">{{ shown.title }}</small>
        </div>
        <div class="field">
          <label for="amount">Amount</label>
          <InputNumber
            v-model="form.amount"
            input-id="amount"
            mode="currency"
            currency="EUR"
            locale="en-IE"
            :min="0"
            :max="1000000"
            :invalid="!!shown.amountCents"
            fluid
            @input="form.amount = typeof $event.value === 'number' ? $event.value : null"
          />
          <small v-if="shown.amountCents" class="error">{{ shown.amountCents }}</small>
        </div>
        <div class="field">
          <label for="date">Paid on</label>
          <InputText id="date" v-model="form.date" type="date" :max="today" :invalid="!!shown.date" fluid />
          <small v-if="shown.date" class="error">{{ shown.date }}</small>
        </div>
        <div class="field wide">
          <label for="category">Category</label>
          <Select v-model="form.category" input-id="category" :options="[...CATEGORIES]" fluid />
        </div>
        <div class="actions wide">
          <Button type="submit" :label="id ? 'Send again' : 'Submit expense'" />
          <Button label="Cancel" severity="secondary" variant="text" @click="router.back()" />
        </div>
      </div>
      <aside class="card" aria-live="polite">
        <h2>Who will approve it</h2>
        <ApprovalPath :steps active />
      </aside>
    </form>
  </template>
</template>
