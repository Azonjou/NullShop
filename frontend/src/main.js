import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import Catalog from './pages/Catalog.vue'
import Product from './pages/Product.vue'
import Account from './pages/Account.vue'
import Basket from './pages/Basket.vue'
import Compare from './pages/Compare.vue'
import NotFound from './pages/NotFound.vue'
import './style.css'
import { pinia } from './stores/session'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Catalog },
    { path: '/product/:id(\\d+)', component: Product, props: route => ({ id: Number(route.params.id) }) },
    { path: '/account', component: Account },
    { path: '/cart', component: Basket },
    { path: '/compare', component: Compare },
    { path: '/:pathMatch(.*)*', component: NotFound },
  ],
  scrollBehavior: (_to, _from, saved) => saved || { top: 0 },
})

createApp(App).use(pinia).use(router).mount('#app')
