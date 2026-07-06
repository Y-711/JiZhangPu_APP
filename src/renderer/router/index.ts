import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      redirect: '/add'
    },
    {
      path: '/add',
      name: 'add',
      component: () => import('../pages/AddExpense.vue')
    },
    {
      path: '/expenses',
      name: 'expenses',
      component: () => import('../pages/ExpenseList.vue')
    },
    {
      path: '/statistics',
      name: 'statistics',
      component: () => import('../pages/Statistics.vue')
    },
    {
      path: '/categories',
      name: 'categories',
      component: () => import('../pages/Categories.vue')
    },
    {
      path: '/snake',
      name: 'snake',
      component: () => import('../pages/SnakeGame.vue')
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('../pages/Settings.vue')
    }
  ]
})

export default router
