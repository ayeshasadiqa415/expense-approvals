<script setup lang="ts">
import ExpenseTable from '../components/ExpenseTable.vue'
import { useExpenses } from '../stores/expenses'

const store = useExpenses()
</script>

<template>
  <div class="page-head">
    <h1>To approve</h1>
  </div>
  <ExpenseTable v-if="store.waitingForMe.length" :expenses="store.waitingForMe" show-submitter />
  <p v-else class="empty">Nothing is waiting for you.</p>
</template>
