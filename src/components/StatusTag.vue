<script setup lang="ts">
import Tag from 'primevue/tag'
import type { Status } from '../domain/types'

defineProps<{ status: Status }>()

const looks = {
  pending: { label: 'Waiting', severity: 'info' },
  approved: { label: 'Approved', severity: 'success' },
  rejected: { label: 'Rejected', severity: 'danger' },
  returned: { label: 'Sent back', severity: 'warn' },
} as const
</script>

<template>
  <Tag :value="looks[status].label" :severity="looks[status].severity" />
</template>
