import axios from 'axios'
import { storeToRefs } from 'pinia'
import { pinia, useSessionStore } from '../stores/session'

export const baseURL = import.meta.env.VITE_API_BASE_URL || '/api'
export const api = axios.create({ baseURL, timeout: 15000 })
const tokenClient = axios.create({ baseURL, timeout: 15000 })
const auth = useSessionStore(pinia)

export const { session } = storeToRefs(auth)
export const saveSession = auth.saveSession
export const accessToken = refresh_token => tokenClient.post('/users/access-token', { refresh_token })
export const refreshToken = refresh_token => tokenClient.post('/users/refresh-token', { refresh_token })

api.interceptors.request.use(config => {
  config.sessionKey = session.value?.refresh_token
  if (session.value) {
    config.headers.Authorization = 'Bearer ' + session.value.access_token
  }
  return config
})

// Если несколько запросов пришли с истекшим токеном, обновляем его один раз
const pending = new Map()
api.interceptors.response.use(
  response => response,
  async error => {
    const config = error.config
    const current = session.value
    if (
      current &&
      config?.sessionKey === current.refresh_token &&
      !config.retried &&
      error.response?.status === 401 &&
      ['Token has expired', 'Could not validate credentials'].includes(error.response?.data?.detail)
    ) {
      config.retried = true
      if (config.headers.Authorization === 'Bearer ' + current.access_token) {
        if (!pending.has(current.refresh_token)) {
          pending.set(
            current.refresh_token,
            accessToken(current.refresh_token)
              .then(({ data }) => {
                if (session.value === current) {
                  saveSession({ ...current, access_token: data.access_token })
                }
              })
              .catch(failure => {
                if (failure.response?.status === 401 && session.value === current) {
                  saveSession(null)
                }
                throw new Error(
                  failure.response?.status === 401
                    ? 'Сессия истекла. Войдите снова.'
                    : 'Не удалось обновить сессию.',
                )
              })
              .finally(() => pending.delete(current.refresh_token)),
          )
        }
        await pending.get(current.refresh_token)
      }
      if (session.value?.refresh_token === current.refresh_token) {
        return api.request(config)
      }
    }
    const detail = error.response?.data?.detail
    const translations = {
      'Incorrect email or password': 'Проверьте почту и пароль.',
      'Email already registered': 'Эта почта уже зарегистрирована.',
      'Review already exists': 'У вас уже есть активный отзыв. Магазин принимает один отзыв на покупателя.',
      'Product not found or inactive': 'Товар больше недоступен.',
      'Category not found or inactive': 'Категория больше недоступна.',
      'Order not found': 'В вашем аккаунте нет заказа с таким номером.',
      'User not found or inactive': 'Пользователь не найден или уже отключён.',
      'Cart is empty': 'Корзина пуста.',
    }
    const message = Array.isArray(detail)
      ? detail.map(issue => issue.loc.slice(1).join('.') + ' — ' + issue.msg).join('\n')
      : typeof detail === 'string'
        ? translations[detail] || detail
        : undefined
    throw Object.assign(
      new Error(
        message ||
          (error.response
            ? 'Сервер вернул ошибку ' + error.response.status
            : 'Не удалось связаться с магазином. Проверьте подключение.'),
      ),
      { status: error.response?.status },
    )
  },
)
