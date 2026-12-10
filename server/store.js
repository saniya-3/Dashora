import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { products as seedProducts } from '../src/data/products.js'

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

export function createStore({ filePath = fileURLToPath(new URL('./data/store.json', import.meta.url)), initialProducts = seedProducts } = {}) {
  let writeQueue = Promise.resolve()
  let initialized

  async function read() {
    try {
      return JSON.parse(await readFile(filePath, 'utf8'))
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      const database = {
        products: initialProducts.map((product) => ({ ...product, stock: product.stock ?? 100, active: true })),
        orders: [],
      }
      await mkdir(dirname(filePath), { recursive: true })
      await writeFile(filePath, JSON.stringify(database, null, 2), 'utf8')
      return database
    }
  }

  function initialize() {
    if (!initialized) initialized = read()
    return initialized
  }

  async function mutate(mutator) {
    const run = writeQueue.then(async () => {
      await initialize()
      const database = await read()
      const result = mutator(database)
      const temporaryPath = `${filePath}.tmp`
      await writeFile(temporaryPath, JSON.stringify(database, null, 2), 'utf8')
      await rename(temporaryPath, filePath)
      return clone(result)
    })
    writeQueue = run.catch(() => {})
    return run
  }

  async function snapshot() {
    await initialize()
    await writeQueue
    return read()
  }

  return {
    async listProducts({ includeInactive = false } = {}) {
      const database = await snapshot()
      return database.products.filter((product) => includeInactive || product.active !== false)
    },

    async getProduct(id) {
      const database = await snapshot()
      return database.products.find((product) => product.id === id && product.active !== false) || null
    },

    async saveProduct(product) {
      return mutate((database) => {
        const index = database.products.findIndex((item) => item.id === product.id)
        if (index < 0) database.products.push({ ...product, active: true })
        else database.products[index] = { ...database.products[index], ...product }
        return database.products.find((item) => item.id === product.id)
      })
    },

    async removeProduct(id) {
      return mutate((database) => {
        const before = database.products.length
        database.products = database.products.filter((product) => product.id !== id)
        return database.products.length !== before
      })
    },

    async setStock(id, stock) {
      return mutate((database) => {
        const product = database.products.find((item) => item.id === id && item.active !== false)
        if (!product) return null
        product.stock = stock
        return product
      })
    },

    async listOrders() {
      const database = await snapshot()
      return database.orders.sort((left, right) => right.placedAt.localeCompare(left.placedAt))
    },

    async createOrder({ customer, items, deliveryCharge, freeDeliveryThreshold }) {
      return mutate((database) => {
        const requested = new Map()
        for (const item of items) {
          requested.set(item.productId, (requested.get(item.productId) || 0) + item.quantity)
        }

        const purchasedItems = []
        for (const [productId, quantity] of requested) {
          const product = database.products.find((entry) => entry.id === productId && entry.active !== false)
          if (!product) {
            const error = new Error(`Product "${productId}" is no longer available.`)
            error.status = 409
            throw error
          }
          if (product.stock < quantity) {
            const error = new Error(`${product.name} only has ${product.stock} left in stock.`)
            error.status = 409
            throw error
          }
          purchasedItems.push({ ...product, quantity })
        }

        const subtotal = purchasedItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
        const delivery = subtotal >= freeDeliveryThreshold ? 0 : deliveryCharge
        for (const item of purchasedItems) {
          const product = database.products.find((entry) => entry.id === item.id)
          product.stock -= item.quantity
        }

        const order = {
          id: `DAS-${randomUUID().slice(0, 8).toUpperCase()}`,
          customer: { ...customer },
          items: purchasedItems,
          subtotal,
          delivery,
          total: subtotal + delivery,
          status: 'placed',
          placedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        database.orders.push(order)
        return order
      })
    },

    async updateOrderStatus(id, status) {
      return mutate((database) => {
        const order = database.orders.find((item) => item.id === id)
        if (!order) return null

        if (order.status !== 'cancelled' && status === 'cancelled') {
          for (const item of order.items) {
            const product = database.products.find((entry) => entry.id === item.id)
            if (product) product.stock += item.quantity
          }
        } else if (order.status === 'cancelled' && status !== 'cancelled') {
          for (const item of order.items) {
            const product = database.products.find((entry) => entry.id === item.id && entry.active !== false)
            if (!product || product.stock < item.quantity) {
              const error = new Error(`${item.name} is no longer available in enough quantity to reopen this order.`)
              error.status = 409
              throw error
            }
          }
          for (const item of order.items) {
            const product = database.products.find((entry) => entry.id === item.id)
            product.stock -= item.quantity
          }
        }

        order.status = status
        order.updatedAt = new Date().toISOString()
        return order
      })
    },
  }
}
