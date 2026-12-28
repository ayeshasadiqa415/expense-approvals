<script setup lang="ts">
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import { RouterLink } from 'vue-router'
import { formatCents, formatDay } from '../domain/format'
import type { Expense } from '../domain/types'
import { currentStep } from '../domain/workflow'
import { useExpenses } from '../stores/expenses'
import StatusTag from './StatusTag.vue'

defineProps<{ expenses: Expense[]; showSubmitter?: boolean }>()

const store = useExpenses()

function waitingOn(expense: Expense) {
  const step = currentStep(expense)
  return step ? `for ${store.nameOf(step.approverId)}` : ''
}
</script>

<template>
  <DataTable :value="expenses" data-key="id" sort-field="date" :sort-order="-1" class="expense-table">
    <Column field="title" header="Expense" sortable>
      <template #body="{ data }: { data: Expense }">
        <RouterLink :to="`/expenses/${data.id}`">{{ data.title }}</RouterLink>
        <span class="muted">{{ data.id }}, {{ data.category }}</span>
      </template>
    </Column>
    <Column v-if="showSubmitter" field="submittedBy" header="From">
      <template #body="{ data }: { data: Expense }">{{ store.nameOf(data.submittedBy) }}</template>
    </Column>
    <Column field="date" header="Paid on" sortable>
      <template #body="{ data }: { data: Expense }">{{ formatDay(data.date) }}</template>
    </Column>
    <Column field="status" header="Status" sortable>
      <template #body="{ data }: { data: Expense }">
        <StatusTag :status="data.status" /> <span class="waiting">{{ waitingOn(data) }}</span>
      </template>
    </Column>
    <Column field="amountCents" header="Amount" sortable class="amount">
      <template #body="{ data }: { data: Expense }">{{ formatCents(data.amountCents) }}</template>
    </Column>
  </DataTable>
</template>
