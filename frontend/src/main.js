import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import Catalog from './pages/Catalog.vue'
import Product from './pages/Product.vue'
import Account from './pages/Account.vue'
import Basket from './pages/Basket.vue'
import { session } from './api/client'
import './style.css'
import { pinia } from './stores/session'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Catalog },
    { path: '/product/:id(\\d+)', component: Product, props: route => ({ id: Number(route.params.id) }) },
    { path: '/account', component: Account },
    { path: '/cart', component: Basket, beforeEnter: () => session.value ? true : '/account?next=cart' },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: (_to, _from, saved) => saved || { top: 0 },
})
createApp(App).use(pinia).use(router).mount('#app')
