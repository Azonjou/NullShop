import { api } from './client'

export const health = () => api.get('/')

export const users = {
  register: (email, password, role) => api.post('/users/', { email, password, role }),
  login: (username, password) => api.post('/users/token', new URLSearchParams({ username, password })),
  password: (old_password, new_password) => api.put('/users/change-password', { old_password, new_password }),
  deactivate: id => api.delete('/users/' + id),
}

export const categories = {
  list: () => api.get('/categories/'),
  create: body => api.post('/categories/', body),
  update: (id, body) => api.put('/categories/' + id, body),
  remove: id => api.delete('/categories/' + id),
}

function productForm(product, image) {
  const form = new FormData()
  for (const [key, value] of Object.entries(product)) {
    if (value != null) {
      form.append(key, String(value))
    }
  }
  if (image) {
    form.append('image', image)
  }
  return form
}

export const products = {
  list: params => api.get('/products/', { params }),
  get: id => api.get('/products/' + id),
  byCategory: id => api.get('/products/category/' + id),
  create: (body, image) => api.post('/products/', productForm(body, image)),
  update: (id, body, image) => api.put('/products/' + id, productForm(body, image)),
  remove: id => api.delete('/products/' + id),
  reviews: (id, page = 1, page_size = 10) =>
    api.get('/products/' + id + '/reviews', { params: { page, page_size } }),
}

export const reviews = {
  list: () => api.get('/reviews/'),
  create: body => api.post('/reviews/', body),
  remove: id => api.delete('/reviews/' + id),
}

export const cart = {
  get: () => api.get('/cart/'),
  add: (product_id, quantity = 1) => api.post('/cart/items', { product_id, quantity }),
  setQuantity: (id, quantity) => api.put('/cart/items/' + id, { quantity }),
  remove: id => api.delete('/cart/items/' + id),
  clear: () => api.delete('/cart/'),
}

export const orders = {
  checkout: () => api.post('/orders/checkout'),
  list: (page = 1, page_size = 10) => api.get('/orders/', { params: { page, page_size } }),
  get: id => api.get('/orders/' + id),
}
