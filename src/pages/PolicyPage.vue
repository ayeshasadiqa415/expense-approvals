<script setup lang="ts">
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import InputNumber from 'primevue/inputnumber'
import { computed, reactive, ref, watch } from 'vue'
import { findPolicyProblem } from '../domain/policy'
import { CATEGORIES, type Category, type Policy } from '../domain/types'
import { useExpenses } from '../stores/expenses'

const store = useExpenses()
const saved = ref(false)
const form = reactive({ finance: 0, director: 0, categories: [] as Category[] })

watch(
  () => store.policy,
  (policy) => {
    form.finance = policy.financeFromCents / 100
    form.director = policy.directorFromCents / 100
    form.categories = [...policy.financeCategories]
  },
  { immediate: true },
)
watch([form, () => store.userId], () => (saved.value = false), { flush: 'sync' })

const next = computed<Policy>(() => ({
  financeFromCents: Math.round((form.finance ?? 0) * 100),
  directorFromCents: Math.round((form.director ?? 0) * 100),
  financeCategories: CATEGORIES.filter((category) => form.categories.includes(category)),
}))
const problem = computed(() => findPolicyProblem(next.value))

function save() {
  if (problem.value) return
  store.savePolicy(next.value)
  // The form refreshes from the store first, which clears the message, so show it afterwards.
  queueMicrotask(() => (saved.value = true))
}
</script>

<template>
  <div class="page-head">
    <div>
      <h1>Policy</h1>
      <p class="muted">
        A line manager looks at every expense.
        {{
          store.canEditPolicy
            ? 'Changes apply to expenses submitted from now on.'
            : 'Only finance can change these rules.'
        }}
      </p>
    </div>
  </div>
  <form class="card fields policy" @submit.prevent="save">
    <div class="field">
      <label for="finance-limit">Finance also approves from</label>
      <InputNumber
        v-model="form.finance"
        input-id="finance-limit"
        mode="currency"
        currency="EUR"
        locale="en-IE"
        :min="0"
        :disabled="!store.canEditPolicy"
        fluid
      />
    </div>
    <div class="field">
      <label for="director-limit">The director also approves from</label>
      <InputNumber
        v-model="form.director"
        input-id="director-limit"
        mode="currency"
        currency="EUR"
        locale="en-IE"
        :min="0"
        :disabled="!store.canEditPolicy"
        fluid
      />
    </div>
    <fieldset class="wide" :disabled="!store.canEditPolicy">
      <legend>Finance checks these at any amount</legend>
      <label v-for="category in CATEGORIES" :key="category" class="check">
        <Checkbox v-model="form.categories" :value="category" :disabled="!store.canEditPolicy" />
        {{ category }}
      </label>
    </fieldset>
    <div v-if="store.canEditPolicy" class="actions wide">
      <Button type="submit" label="Save policy" :disabled="!!problem" />
      <span v-if="problem" class="error" role="alert">{{ problem }}</span>
      <span v-else-if="saved" role="status">Saved.</span>
    </div>
  </form>
</template>
