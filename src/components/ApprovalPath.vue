<script setup lang="ts">
import type { Step } from '../domain/types'
import { useExpenses } from '../stores/expenses'

const props = defineProps<{ steps: Step[]; /** False once nobody else will be asked. */ active: boolean }>()
const store = useExpenses()

const labels = { approved: 'Approved', rejected: 'Rejected', returned: 'Sent back' }

function describe(step: Step) {
  if (step.decision) return labels[step.decision]
  if (!props.active) return 'Not asked'
  return step === props.steps.find((candidate) => !candidate.decision) ? 'Next' : 'Later'
}
</script>

<template>
  <ol class="path">
    <li v-for="step in steps" :key="step.approverId" :class="step.decision ?? 'open'">
      <strong>{{ store.nameOf(step.approverId) }}</strong>
      <span class="muted">{{ step.why }}</span>
      <span class="path-state">{{ describe(step) }}</span>
    </li>
  </ol>
</template>
