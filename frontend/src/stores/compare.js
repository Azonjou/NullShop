import { defineStore } from 'pinia'

export const useCompare = defineStore('compare', {
  state: () => ({ items: [] }),
  actions: {
    toggle(product) {
      const index = this.items.findIndex(item => item.id === product.id)
      if (index >= 0) {
        this.items.splice(index, 1)
      } else if (this.items.length < 4) {
        this.items.push(product)
      }
    },
  },
})
