import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import { createApp } from 'vue'
import App from './App.vue'
import { buildRouter } from './router'
import './styles.css'
import { theme } from './theme'

createApp(App).use(createPinia()).use(buildRouter()).use(PrimeVue, { theme }).mount('#app')
