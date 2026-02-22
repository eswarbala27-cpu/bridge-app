import { createRouter, createWebHistory } from 'vue-router'

// Import views
import IloListData from '../views/IloListData.vue'
import LoginPage from '../views/Login.vue'
const routes = [
    { path: '/', name: 'LoginPage', component: LoginPage   },
    { path: '/ilo_lists', name: 'IloListData', component: IloListData }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
