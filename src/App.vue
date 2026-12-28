<script setup lang="ts">
import Badge from 'primevue/badge'
import Button from 'primevue/button'
import Select from 'primevue/select'
import { RouterLink, RouterView } from 'vue-router'
import { useExpenses } from './stores/expenses'

const store = useExpenses()
const options = store.people.map(({ id, name, role }) => ({ id, label: `${name}, ${role}` }))
</script>

<template>
  <div class="layout">
    <header class="sidebar">
      <p class="brand">Expense Approvals</p>
      <nav aria-label="Main">
        <RouterLink to="/">My expenses</RouterLink>
        <RouterLink to="/approvals">
          To approve
          <Badge v-if="store.waitingForMe.length" :value="store.waitingForMe.length" />
        </RouterLink>
        <RouterLink to="/policy">Policy</RouterLink>
      </nav>
      <div class="persona">
        <label for="persona">Use the demo as</label>
        <Select v-model="store.userId" input-id="persona" :options option-label="label" option-value="id" fluid />
        <Button label="Reset demo data" variant="text" size="small" @click="store.resetDemo" />
      </div>
    </header>
    <main>
      <RouterView />
    </main>
  </div>
</template>
