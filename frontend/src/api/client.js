import axios from 'axios'
import { ref } from 'vue'

export const baseURL = import.meta.env.VITE_API_BASE_URL || '/api'
export const api = axios.create({ baseURL, timeout: 15000 })
const tokenClient = axios.create({ baseURL, timeout: 15000 })
const key = 'nullshop.session'
function readSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || 'null')
    return saved?.access_token && saved?.refresh_token ? saved : null
  } catch { return null }
}
export const session = ref(readSession())
export function saveSession(tokens) {
  session.value = tokens
  if (tokens) sessionStorage.setItem(key, JSON.stringify(tokens))
  else sessionStorage.removeItem(key)
}
export const accessToken = (refresh_token) =>
  tokenClient.post('/users/access-token', { refresh_token })
export const refreshToken = (refresh_token) =>
  tokenClient.post('/users/refresh-token', { refresh_token })

api.interceptors.request.use(config => {
  if (session.value) config.headers.Authorization = 'Bearer ' + session.value.access_token
  return config
})

// Если несколько запросов пришли с истекшим токеном, обновляем его один раз
let pending
api.interceptors.response.use(response => response, async error => {
  const config = error.config
  const current = session.value
  if (current && config && !config.retried && error.response?.status === 401 &&
      ['Token has expired', 'Could not validate credentials'].includes(error.response?.data?.detail)) {
    config.retried = true
    if (config.headers.Authorization === 'Bearer ' + current.access_token) {
      pending ??= accessToken(current.refresh_token).then(({ data }) => {
        if (session.value === current) saveSession({ ...current, access_token: data.access_token })
      }).catch(failure => {
        if (failure.response?.status === 401 && session.value === current) saveSession(null)
        throw new Error(failure.response?.status === 401 ? 'Сессия истекла. Войдите снова.' : 'Не удалось обновить сессию.')
      }).finally(() => { pending = undefined })
      await pending
    }
    if (session.value?.refresh_token === current.refresh_token) return api.request(config)
  }
  const detail = error.response?.data?.detail
  const translations = {
    'Incorrect email or password': 'Проверьте почту и пароль.',
    'Email already registered': 'Эта почта уже зарегистрирована.',
    'Review already exists': 'Вы уже оставили отзыв.',
    'Cart is empty': 'Корзина пуста.',
  }
  const message = Array.isArray(detail)
    ? detail.map(issue => issue.loc.slice(1).join('.') + ' — ' + issue.msg).join('\n')
    : typeof detail === 'string' ? translations[detail] || detail : undefined
  throw new Error(message || (error.response ? 'Сервер вернул ошибку ' + error.response.status : 'Не удалось связаться с магазином. Проверьте подключение.'))
})
