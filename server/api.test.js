import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { createServer } from 'node:http'
import { createApp } from './app.js'
import { createStore } from './store.js'

const adminKey = 'test-admin-key'
const testProduct = {
  id: 'api-test-apple',
  name: 'Test Apples',
  detail: '3 pcs',
  category: 'Fruits',
  price: 42,
  image: 'https://example.test/apple.jpg',
  stock: 5,
}

let server
let baseUrl
let directory

before(async () => {
  directory = await mkdtemp(join(tmpdir(), 'dashora-api-'))
  const app = createApp({
    store: createStore({ filePath: join(directory, 'store.json'), initialProducts: [testProduct] }),
    adminKey,
  })
  server = createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  if (directory) await rm(directory, { recursive: true, force: true })
})

async function request(path, { method = 'GET', body, key = adminKey } = {}) {
  const headers = {}
  if (body !== undefined) headers['content-type'] = 'application/json'
  if (key) headers['x-admin-key'] = key
  return fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

test('public product API filters catalogues and hides removed items', async () => {
  const initial = await request('/api/products')
  assert.equal(initial.status, 200)
  assert.equal((await initial.json()).length, 1)

  const filtered = await request('/api/products?q=apples&category=Fruits')
  assert.equal((await filtered.json())[0].id, testProduct.id)

  const created = await request('/api/admin/products', {
    method: 'POST',
    body: { ...testProduct, id: 'created-orange', name: 'Created Orange', category: 'Fruits' },
  })
  assert.equal(created.status, 201)
  const invalid = await request('/api/admin/products', {
    method: 'POST',
    body: { ...testProduct, id: 'bad-product', price: -1 },
  })
  assert.equal(invalid.status, 400)
  const invalidSalePrice = await request('/api/admin/products', {
    method: 'POST',
    body: { ...testProduct, id: 'bad-sale-price', price: 42, originalPrice: 40 },
  })
  assert.equal(invalidSalePrice.status, 400)
  const removed = await request('/api/admin/products/created-orange', { method: 'DELETE' })
  assert.equal(removed.status, 204)
  const missing = await request('/api/products/created-orange')
  assert.equal(missing.status, 404)
})

test('admin endpoints reject missing and invalid credentials', async () => {
  const missing = await request('/api/admin/products', { key: '' })
  assert.equal(missing.status, 401)
  const wrong = await request('/api/admin/orders', { key: 'wrong' })
  assert.equal(wrong.status, 401)
  const authenticated = await request('/api/admin/session', { method: 'POST', body: {} })
  assert.deepEqual(await authenticated.json(), { authenticated: true })
})

test('orders use server prices, decrement stock atomically, and can be managed', async () => {
  const created = await request('/api/orders', {
    method: 'POST',
    key: '',
    body: {
      customer: { name: 'Test Customer', phone: '9876543210', address: '24 Test Lane, Bengaluru' },
      items: [{ productId: testProduct.id, quantity: 2 }],
    },
  })
  assert.equal(created.status, 201)
  const order = await created.json()
  assert.equal(order.subtotal, 84)
  assert.equal(order.delivery, 25)
  assert.equal(order.total, 109)
  assert.equal(order.items[0].price, testProduct.price)

  const stock = await request('/api/admin/products', { method: 'GET' })
  assert.equal((await stock.json())[0].stock, 3)

  const status = await request(`/api/admin/orders/${order.id}/status`, {
    method: 'PATCH',
    body: { status: 'cancelled' },
  })
  assert.equal((await status.json()).status, 'cancelled')

  const replenishedStock = await request('/api/admin/products', { method: 'GET' })
  assert.equal((await replenishedStock.json())[0].stock, 5)

  const reopen = await request(`/api/admin/orders/${order.id}/status`, {
    method: 'PATCH',
    body: { status: 'packing' },
  })
  assert.equal((await reopen.json()).status, 'packing')

  const reservedAgain = await request('/api/admin/products', { method: 'GET' })
  assert.equal((await reservedAgain.json())[0].stock, 3)

  const oversell = await request('/api/orders', {
    method: 'POST',
    key: '',
    body: {
      customer: { name: 'Test Customer', phone: '9876543210', address: '24 Test Lane, Bengaluru' },
      items: [{ productId: testProduct.id, quantity: 4 }],
    },
  })
  assert.equal(oversell.status, 409)
})
