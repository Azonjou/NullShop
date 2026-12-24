import { test, expect } from '@playwright/test'
import path from 'node:path'

const button = (page, name) => page.getByRole('button', { name, exact: true })

async function shot(page, name) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  if (process.env.SHOTS) {
    await page.screenshot({
      path: path.join(process.env.SHOTS, test.info().project.name + '-' + name + '.png'),
      fullPage: true,
    })
  }
}

async function setup(page, role = 'buyer') {
  const product = { id: 1, name: 'Чай жасминовый', price: '199.90', category_id: 1, stock: 4, rating: 4.5 }
  const products = ['Чай жасминовый', 'Кофе', 'Какао', 'Чай зелёный', 'Чай белый'].map((name, i) => ({
    ...product,
    name,
    id: i + 1,
    rating: [4.5, 0, 5, 4, 3][i],
    stock: [4, 0, 5, 1, 8][i],
  }))
  const orders = Array.from({ length: 11 }, (_, i) => ({
    id: 11 - i,
    status: 'pending',
    created_at: '2026-11-' + (28 - i) + 'T09:00:00Z',
    total_amount: '599.70',
    items: [{ id: 1, product_id: 1, quantity: 3, total_price: '599.70', unit_price: '199.90' }],
  }))
  const token = {
    access_token:
      'a.' +
      Buffer.from(JSON.stringify({ role: role || 'buyer', id: 7, sub: 'buyer@example.org' })).toString(
        'base64url',
      ) +
      '.x',
    refresh_token: 'test',
  }
  if (role) {
    await page.addInitScript(t => sessionStorage.setItem('nullshop.session', JSON.stringify(t)), token)
  }
  const state = { quantity: 3, changes: [], reviews: [], orders }
  await page.route(
    url => url.pathname.startsWith('/api/'),
    async route => {
      const req = route.request()
      const url = new URL(req.url())
      const key = url.pathname.slice(4)
      const n = Number(url.searchParams.get('page') || 1)
      const send = json => route.fulfill({ json })
      if (req.method() !== 'GET') {
        state.changes.push(key)
      }
      if (key === '/users/token') {
        return send(token)
      }
      if (req.method() === 'DELETE') {
        if (key === '/cart/') {
          state.quantity = 0
        }
        if (key.startsWith('/reviews/')) {
          state.reviews = []
        }
        return route.fulfill({ status: 204 })
      }
      if (key === '/categories/') {
        return send([{ id: 1, name: 'Напитки' }])
      }
      if (key === '/products/') {
        return send({ items: products, total: products.length, page_size: 12 })
      }
      if (key.endsWith('/reviews')) {
        return send({ items: state.reviews, total: state.reviews.length, page_size: 10 })
      }
      if (key.startsWith('/products/')) {
        return send(products[Number(key.split('/').pop()) - 1])
      }
      if (key === '/reviews/') {
        state.reviews.push({ ...req.postDataJSON(), user_id: 7, id: 9, comment_date: '2026-10-10' })
        return send(state.reviews[0])
      }
      if (key === '/cart/') {
        if (state.offline) {
          return route.abort()
        }
        const quantity = state.quantity
        return send({
          total_quantity: quantity,
          total_price: quantity * 199.9,
          items: quantity ? [{ id: 1, quantity, product }] : [],
        })
      }
      if (key.startsWith('/cart/items')) {
        const { quantity } = req.postDataJSON()
        if (req.method() === 'POST') {
          state.quantity += quantity
        } else {
          state.quantity = quantity
        }
        if (state.lose) {
          state.offline = true
          return route.abort()
        }
        return send({ quantity: state.quantity, product })
      }
      if (key === '/orders/') {
        return send({
          total: state.orders.length,
          page: n,
          page_size: 10,
          items: state.orders.slice(10 * n - 10, 10 * n),
        })
      }
      if (key === '/orders/checkout') {
        return send(orders[0])
      }
      if (key === '/orders/11') {
        return send(orders[0])
      }
      if (key === '/users/change-password') {
        return send({})
      }
      return route.fulfill({ status: 404, json: { detail: 'Order not found' } })
    },
  )
  return state
}

test('Корзина, остаток, оформление', async ({ page }) => {
  const state = await setup(page)
  await page.goto('/cart')
  await expect(page.locator('article strong')).toContainText('599,70')
  await button(page, '+1').click()
  await expect(button(page, '+1')).toBeDisabled()
  await page.reload()
  await expect(page.locator('nav b')).toHaveText('4')
  for (let i = 3; i > 0; i--) {
    await button(page, '−1').click()
    await expect(page.locator('nav b')).toHaveText(String(i))
  }
  await expect(button(page, '−1')).toBeDisabled()
  await button(page, '+1').click()
  await expect(page.locator('nav b')).toHaveText('2')
  expect(state.quantity).toBe(2)
  await shot(page, 'cart')
  await button(page, 'Очистить корзину').click()
  await button(page, 'Отмена').click()
  await button(page, 'Оформить заказ').click()
  await expect(page.getByText('Заказ № 11 оформлен')).toBeVisible()
  await page.context().grantPermissions(['clipboard-write', 'clipboard-read'])
  await button(page, 'Скопировать номер').click()
  await expect(page.getByText('Номер скопирован')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('11')
})

test('Оценка и удаление', async ({ page }) => {
  const state = await setup(page)
  await page.goto('/product/1')
  const stars = page.getByRole('radio')
  if (test.info().project.name === 'mobile') {
    await stars.nth(2).tap()
  } else {
    await stars.nth(2).click()
  }
  await page.keyboard.press('ArrowRight')
  await expect(stars.nth(3)).toBeChecked()
  await page.keyboard.press('ArrowLeft')
  await stars.last().hover()
  await page.locator('textarea').fill('я'.repeat(500))
  await page.locator('textarea').hover()
  await expect(page.getByText('500/500')).toBeVisible()
  await expect(page.locator('.text-amber-500')).toHaveCount(3)
  await page.locator('textarea').fill('Свежий чай, приятный аромат.')
  await shot(page, 'review')
  await button(page, 'Опубликовать отзыв').click()
  const remove = button(page, 'Удалить отзыв')
  await remove.click()
  expect(state.reviews[0].grade).toBe(3)
  await page.keyboard.press('Escape')
  await expect(remove).toBeFocused()
  await remove.click()
  await shot(page, 'dialog')
  await button(page, 'Удалить').click()
  await expect(page.getByText('0/500')).toBeVisible()
  expect(state.changes).toEqual(['/reviews/', '/reviews/9'])
})

test('История, поиск и пароль', async ({ page }) => {
  const state = await setup(page)
  await page.goto('/account')
  await button(page, 'Заказы').click()
  await expect(page.locator('.order-row')).toHaveCount(10)
  await button(page, 'Далее').click()
  await expect(page.locator('.order-row')).toHaveCount(1)
  await button(page, 'Назад').click()
  await page.locator('.order-row').first().click()
  await expect(page.getByText('Товар № 1', { exact: false })).toBeVisible()
  await shot(page, 'orders')
  await page.getByLabel('Номер заказа').fill('99')
  await button(page, 'Найти заказ').click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.locator('article')).toHaveCount(0)
  await button(page, 'Безопасность').click()
  await shot(page, 'security')
  for (const field of await page.locator('input[type=password]').all()) {
    await field.fill('password1')
  }
  await button(page, 'Показать').first().click()
  await expect(page.locator('input[type=password]')).toHaveCount(2)
  await page.getByLabel('Повторите новый пароль').fill('password2')
  await button(page, 'Сохранить пароль').click()
  await expect(page.getByText('Пароли не совпадают.')).toBeVisible()
  expect(state.changes).toEqual([])
  await page.getByLabel('Повторите новый пароль').fill('password1')
  await button(page, 'Сохранить пароль').click()
  await expect(page.getByText('Пароль изменён.')).toBeVisible()
})

test('Гость и ограничение остатка', async ({ page }) => {
  const state = await setup(page, null)
  await page.goto('/product/1')
  await button(page, 'Добавить в корзину').click()
  await page.getByText('Перейти в корзину').click()
  await button(page, '+1').click()
  await expect(page.locator('nav b')).toHaveText('2')
  await page.reload()
  await page.getByText('Войти для оформления').click()
  await page.getByLabel('Почта').fill('buyer@example.org')
  await page.getByLabel('Пароль', { exact: true }).fill('password1')
  await button(page, 'Войти').click()
  await expect(page.locator('nav b')).toHaveText('4')
  await expect(page.getByText(/доступно только 4/)).toBeVisible()
  expect(state.quantity).toBe(4)
  await page.getByText('Аккаунт', { exact: true }).first().click()
  await button(page, 'Выйти').click()
  await page.goto('/cart')
  await expect(page.getByText('Корзина пуста')).toBeVisible()
})

test('Потерянный ответ и повтор', async ({ page }) => {
  const state = await setup(page)
  state.quantity = 1
  state.lose = true
  await page.goto('/account')
  await page.evaluate(() => localStorage.setItem('nullshop.guest', '[{"id":1,"quantity":2}]'))
  await page.goto('/cart')
  await expect(button(page, 'Обновить корзину')).toBeVisible()
  state.offline = state.lose = false
  await button(page, 'Обновить корзину').click()
  await expect(page.locator('nav b')).toHaveText('3')
  expect(state.changes).toEqual(['/cart/items'])
})

test('Каталог, сравнение и 404', async ({ page }) => {
  await setup(page, null)
  const query = '/?search=tea&page=2&category_id=1&in_stock=true&min_price=1'
  await page.goto(query)
  await page.getByText('Чай жасминовый').click()
  await button(page, 'Сравнить').click()
  await page.getByText('← Каталог').click()
  await expect(page).toHaveURL(query)
  for (let i = 0; i < 3; i++) {
    await button(page, 'Сравнить').first().click()
  }
  await expect(button(page, 'До 4 товаров')).toBeDisabled()
  await page.getByText('Сравнение 4').click()
  await expect(page.locator('tbody tr')).toHaveCount(4)
  await shot(page, 'compare')
  await button(page, 'Убрать').first().click()
  await button(page, 'Очистить список').click()
  await page.goto('/no-such-page')
  await page.reload()
  await expect(page.getByText(/404/)).toBeVisible()
})

test('Поиск и локальная история', async ({ page }) => {
  await setup(page, null)
  await page.goto('/')
  const field = page.getByRole('searchbox')
  for (const term of ['чай', 'кофе', 'чай']) {
    await field.fill(term)
    await field.press('Enter')
    await expect(page.locator('h1')).toContainText(term)
  }
  await page.reload()
  await field.click()
  await expect(page.locator('.search-history .flex-1')).toHaveText(['чай', 'кофе'])
  await field.press('Escape')
  await expect(page.locator('.search-history')).toBeHidden()
  await field.click()
  await button(page, 'Удалить чай').click()
  await field.click()
  await button(page, 'Очистить историю').click()
  await expect(page.locator('.search-history')).toBeHidden()
  await page.goto('/')
  await expect(page.getByText('Нет оценок')).toBeVisible()
  await expect(page.getByText('Осталось 1 шт.')).toBeVisible()
  await shot(page, 'catalog')
})

for (const count of [0, 1]) {
  test('История из ' + count + ' заказов', async ({ page }) => {
    const state = await setup(page)
    state.orders = state.orders.slice(0, count)
    await page.goto('/account')
    await button(page, 'Заказы').click()
    if (!count) {
      await expect(page.getByText('У вас пока нет заказов.')).toBeVisible()
    }
    await expect(page.locator('.order-row')).toHaveCount(count)
    await expect(button(page, 'Далее')).toHaveCount(0)
  })
}

test('Администратор', async ({ page }) => {
  const state = await setup(page, 'admin')
  await page.goto('/account')
  await button(page, 'Удалить').click()
  await button(page, 'Отмена').click()
  await button(page, 'Удалить').click()
  await page.locator('dialog[open] button').last().click()
  await page.getByText('Отключить пользователя', { exact: true }).click()
  await page.getByLabel('ID пользователя').fill('42')
  await button(page, 'Отключить аккаунт').click()
  await button(page, 'Отключить').click()
  await expect(page.getByText('Аккаунт отключён.')).toBeVisible()
  expect(state.changes).toEqual(['/categories/1', '/users/42'])
})

test('Продавец', async ({ page }) => {
  const state = await setup(page, 'seller')
  await page.goto('/account')
  await button(page, 'Добавить товар').click()
  const file = page.locator('input[type=file]')
  await file.setInputFiles({
    name: 'tea.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
      'base64',
    ),
  })
  await expect(page.getByAltText('Предпросмотр')).toBeVisible()
  await file.setInputFiles({ name: 'large.png', mimeType: 'image/png', buffer: Buffer.alloc(2100000) })
  await expect(page.getByAltText('Предпросмотр')).toHaveCount(0)
  await button(page, 'Отмена').click()
  await button(page, 'Удалить').first().click()
  await page.keyboard.press('Escape')
  await button(page, 'Удалить').nth(1).click()
  await page.locator('dialog[open] button').last().click()
  await expect(page.getByText('Товар удалён.')).toBeVisible()
  expect(state.changes).toEqual(['/products/2'])
})

test('Частичный сбой с разными товарами', async ({ page }) => {
  const state = await setup(page)
  await page.goto('/account')
  await page.evaluate(() =>
    localStorage.setItem(
      'nullshop.guest',
      JSON.stringify([
        { id: 1, quantity: 1 },
        { id: 3, quantity: 2 },
        { id: 2, quantity: 1 },
      ]),
    ),
  )
  const posted = []
  await page.route(
    url => url.pathname === '/api/cart/items',
    route => {
      const body = route.request().postDataJSON()
      posted.push(body.product_id)
      if (posted.length === 2) {
        return route.abort()
      }
      if (body.product_id === 1) {
        state.quantity += body.quantity
      }
      return route.fulfill({ json: body })
    },
  )
  await page.goto('/cart')
  await expect(button(page, 'Обновить корзину')).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('nullshop.guest')).map(r => r.id))).toEqual([
    3, 2,
  ])
  await button(page, 'Обновить корзину').click()
  await expect(button(page, 'Убрать недоступные')).toBeVisible()
  expect(posted).toEqual([1, 3, 3])
  await button(page, 'Убрать недоступные').click()
  expect(await page.evaluate(() => localStorage.getItem('nullshop.guest'))).toBe('[]')
})

test('Регистрация и проверка повтора', async ({ page }) => {
  const state = await setup(page, null)
  await page.goto('/account')
  await button(page, 'Создать аккаунт').click()
  await page.getByLabel('Почта').fill('buyer@example.org')
  await page.getByLabel('Пароль', { exact: true }).fill('password1')
  await page.getByLabel('Повторите пароль').fill('password2')
  await button(page, 'Зарегистрироваться').click()
  expect(state.changes).toEqual([])
  await button(page, 'Уже есть аккаунт').click()
  await expect(page.getByLabel('Повторите пароль')).toHaveCount(0)
})

test('Очистка корзины и повтор после сбоя', async ({ page }) => {
  const state = await setup(page)
  state.offline = true
  await page.goto('/cart')
  await expect(button(page, 'Обновить корзину')).toBeVisible()
  state.offline = false
  await button(page, 'Обновить корзину').click()
  await button(page, 'Очистить корзину').click()
  await button(page, 'Очистить').click()
  await expect(page.getByText('Корзина пуста')).toBeVisible()
  expect(state.changes).toEqual(['/cart/'])
})

test('Загрузка, ошибка, пустая выдача и навигация', async ({ page }) => {
  await setup(page, null)
  let release
  const pause = new Promise(resolve => {
    release = resolve
  })
  await page.route(
    url => url.pathname === '/api/products/',
    async route => {
      await pause
      await route.abort()
    },
    { times: 1 },
  )
  await page.goto('/')
  const loading = page.getByText('Загрузка товаров…')
  await expect(loading).toHaveCount(1)
  release()
  await expect(button(page, 'Повторить')).toBeVisible()
  await expect(loading).toHaveCount(0)
  await page.route(
    url => url.pathname === '/api/products/',
    route => route.fulfill({ json: { total: 0, items: [], page_size: 12 } }),
    { times: 1 },
  )
  await button(page, 'Повторить').click()
  await expect(page.getByText(/Товаров по этому/)).toBeVisible()
  await page.setViewportSize({ width: 375, height: 480 })
  await page.reload()
  await expect(page.locator('.product-card')).toHaveCount(5)
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await button(page, '↑ Наверх').click()
  await expect(button(page, '↑ Наверх')).toHaveCount(0)
})
