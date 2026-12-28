import { createRouter, createWebHashHistory, type RouterHistory } from 'vue-router'
import ApprovalsPage from './pages/ApprovalsPage.vue'
import ExpenseFormPage from './pages/ExpenseFormPage.vue'
import ExpensePage from './pages/ExpensePage.vue'
import MyExpensesPage from './pages/MyExpensesPage.vue'
import NotFoundPage from './pages/NotFoundPage.vue'
import PolicyPage from './pages/PolicyPage.vue'

// Hash URLs work on static hosts that cannot rewrite paths.
export const buildRouter = (history: RouterHistory = createWebHashHistory()) =>
  createRouter({
    history,
    routes: [
      { path: '/', component: MyExpensesPage },
      { path: '/new', component: ExpenseFormPage },
      { path: '/expenses/:id', component: ExpensePage, props: true },
      { path: '/expenses/:id/edit', component: ExpenseFormPage, props: true },
      { path: '/approvals', component: ApprovalsPage },
      { path: '/policy', component: PolicyPage },
      { path: '/:path(.*)*', component: NotFoundPage },
    ],
  })
