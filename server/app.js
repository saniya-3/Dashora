import { timingSafeEqual } from 'node:crypto'
import express from 'express'
import { categories } from '../src/data/categories.js'

const DELIVERY_CHARGE = 25
const FREE_DELIVERY_THRESHOLD = 299
const ORDER_STATUSES = ['placed', 'confirmed', 'packing', 'out_for_delivery', 'delivered', 'cancelled']
const MAX_BODY_BYTES = '100kb'

class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function requireText(value, label, maxLength) {
  if (typeof value !== 'string' || value.trim().length === 0 || value.trim().length > maxLength) {
    throw new ApiError(400, `${label} is required and must be at most ${maxLength} characters.`)
  }
  return value.trim()
}

function requirePrice(value, label) {
  if (!Number.isSafeInteger(value) || value < 1) throw new ApiError(400, `${label} must be a positive whole number.`)
  return value
}

function requireStock(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw new ApiError(400, 'Stock must be a whole number greater than or equal to zero.')
  return value
}

function requireImage(value) {
  const image = requireText(value, 'Image URL', 2048)
  let parsed
  try {
    parsed = new URL(image)
  } catch {
    throw new ApiError(400, 'Image must be an absolute HTTP or HTTPS URL.')
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new ApiError(400, 'Image must be an absolute HTTP or HTTPS URL.')
  return image
}

function validateProduct(body, existing) {
  const category = requireText(body.category, 'Category', 60)
  if (!categories.some((item) => item.name === category)) throw new ApiError(400, 'Choose one of the available product categories.')

  const product = {
    id: existing?.id || requireText(body.id, 'Product ID', 80),
    name: requireText(body.name, 'Product name', 100),
    detail: requireText(body.detail, 'Product detail', 140),
    category,
    price: requirePrice(body.price, 'Price'),
    image: requireImage(body.image),
    stock: requireStock(body.stock),
    originalPrice: null,
  }
  if (body.originalPrice !== undefined && body.originalPrice !== null && body.originalPrice !== '') {
    product.originalPrice = requirePrice(body.originalPrice, 'Original price')
    if (product.originalPrice <= product.price) throw new ApiError(400, 'Original price must be greater than the selling price.')
  }
  if (body.tag) product.tag = requireText(body.tag, 'Product tag', 40)
  return product
}

function isAdminKeyValid(supplied, expected) {
  if (typeof supplied !== 'string' || !expected) return false
  const received = Buffer.from(supplied)
  const configured = Buffer.from(expected)
  return received.length === configured.length && timingSafeEqual(received, configured)
}

export function createApp({ store, adminKey }) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: MAX_BODY_BYTES }))

  app.get('/api/health', (request, response) => response.json({ status: 'ok' }))

  app.get('/api/products', async (request, response, next) => {
    try {
      const query = typeof request.query.q === 'string' ? request.query.q.trim().toLowerCase() : ''
      const category = typeof request.query.category === 'string' ? request.query.category : ''
      const products = await store.listProducts()
      response.json(products.filter((product) => {
        const matchesCategory = !category || product.category === category
        const matchesQuery = !query || `${product.name} ${product.category} ${product.detail}`.toLowerCase().includes(query)
        return matchesCategory && matchesQuery
      }))
    } catch (error) {
      next(error)
    }
  })

  app.get('/api/products/:id', async (request, response, next) => {
    try {
      const product = await store.getProduct(request.params.id)
      if (!product) throw new ApiError(404, 'Product not found.')
      response.json(product)
    } catch (error) {
      next(error)
    }
  })

  const requireAdmin = (request, response, next) => {
    if (!isAdminKeyValid(request.get('x-admin-key'), adminKey)) {
      return response.status(401).json({ error: 'Admin key is invalid or missing.' })
    }
    next()
  }

  app.post('/api/admin/session', requireAdmin, (request, response) => {
    response.json({ authenticated: true })
  })

  app.get('/api/admin/products', requireAdmin, async (request, response, next) => {
    try {
      response.json(await store.listProducts({ includeInactive: true }))
    } catch (error) {
      next(error)
    }
  })

  app.post('/api/admin/products', requireAdmin, async (request, response, next) => {
    try {
      const product = validateProduct(request.body, null)
      if (await store.getProduct(product.id)) throw new ApiError(409, 'A product with this ID already exists.')
      response.status(201).json(await store.saveProduct(product))
    } catch (error) {
      next(error)
    }
  })

  app.put('/api/admin/products/:id', requireAdmin, async (request, response, next) => {
    try {
      const existing = (await store.listProducts({ includeInactive: true })).find((product) => product.id === request.params.id)
      if (!existing) throw new ApiError(404, 'Product not found.')
      const product = validateProduct(request.body, existing)
      response.json(await store.saveProduct(product))
    } catch (error) {
      next(error)
    }
  })

  app.delete('/api/admin/products/:id', requireAdmin, async (request, response, next) => {
    try {
      if (!await store.removeProduct(request.params.id)) throw new ApiError(404, 'Product not found.')
      response.status(204).end()
    } catch (error) {
      next(error)
    }
  })

  app.patch('/api/admin/products/:id/inventory', requireAdmin, async (request, response, next) => {
    try {
      const product = await store.setStock(request.params.id, requireStock(request.body.stock))
      if (!product) throw new ApiError(404, 'Product not found.')
      response.json(product)
    } catch (error) {
      next(error)
    }
  })

  app.post('/api/orders', async (request, response, next) => {
    try {
      const customer = {
        name: requireText(request.body.customer?.name, 'Customer name', 100),
        phone: request.body.customer?.phone,
        address: requireText(request.body.customer?.address, 'Delivery address', 500),
      }
      if (!/^[6-9]\d{9}$/.test(customer.phone || '')) throw new ApiError(400, 'Enter a valid 10-digit Indian mobile number.')

      const items = request.body.items
      if (!Array.isArray(items) || items.length === 0 || items.length > 50) throw new ApiError(400, 'An order must contain between 1 and 50 product lines.')
      for (const item of items) {
        if (typeof item.productId !== 'string' || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) {
          throw new ApiError(400, 'Each order item needs a product ID and a quantity between 1 and 99.')
        }
      }

      const order = await store.createOrder({
        customer,
        items,
        deliveryCharge: DELIVERY_CHARGE,
        freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
      })
      response.status(201).json(order)
    } catch (error) {
      next(error)
    }
  })

  app.get('/api/admin/orders', requireAdmin, async (request, response, next) => {
    try {
      const status = typeof request.query.status === 'string' ? request.query.status : ''
      if (status && !ORDER_STATUSES.includes(status)) throw new ApiError(400, 'Unknown order status.')
      const orders = await store.listOrders()
      response.json(status ? orders.filter((order) => order.status === status) : orders)
    } catch (error) {
      next(error)
    }
  })

  app.patch('/api/admin/orders/:id/status', requireAdmin, async (request, response, next) => {
    try {
      const { status } = request.body
      if (!ORDER_STATUSES.includes(status)) throw new ApiError(400, 'Choose a valid order status.')
      const order = await store.updateOrderStatus(request.params.id, status)
      if (!order) throw new ApiError(404, 'Order not found.')
      response.json(order)
    } catch (error) {
      next(error)
    }
  })

  app.use((request, response) => response.status(404).json({ error: 'API route not found.' }))

  app.use((error, request, response, next) => {
    if (response.headersSent) return next(error)
    if (error instanceof SyntaxError && 'body' in error) {
      return response.status(400).json({ error: 'Request body must be valid JSON.' })
    }
    if (error.status) return response.status(error.status).json({ error: error.message })
    console.error('Unhandled API error:', error)
    return response.status(500).json({ error: 'The server could not complete that request.' })
  })

  return app
}
