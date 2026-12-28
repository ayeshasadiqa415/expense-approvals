<script setup lang="ts">
import Button from 'primevue/button'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import ExpenseTable from '../components/ExpenseTable.vue'
import { formatCents } from '../domain/format'
import { useExpenses } from '../stores/expenses'

const store = useExpenses()
const router = useRouter()

const summary = computed(() => {
  const sum = (status: string) =>
    store.mine.filter((expense) => expense.status === status).reduce((total, { amountCents }) => total + amountCents, 0)
  const returned = store.mine.filter((expense) => expense.status === 'returned').length
  const parts = [`${formatCents(sum('approved'))} approved`, `${formatCents(sum('pending'))} waiting`]
  if (returned) parts.push(`${returned} sent back to you`)
  return parts.join(', ')
})
</script>

<template>
  <div class="page-head">
    <div>
      <h1>My expenses</h1>
      <p v-if="store.mine.length" class="muted">{{ summary }}</p>
    </div>
    <Button label="New expense" @click="router.push('/new')" />
  </div>
  <ExpenseTable v-if="store.mine.length" :expenses="store.mine" />
  <p v-else class="empty">You have not submitted anything yet.</p>
</template>
