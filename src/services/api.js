const API_BASE = '/api'

async function request(path, { method = 'GET', body, adminKey, signal } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (adminKey) headers['X-Admin-Key'] = adminKey

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  })

  if (response.status === 204) return null
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`)
  return data
}

export const api = {
  getProducts(options = {}) {
    const params = new URLSearchParams()
    if (options.query) params.set('q', options.query)
    if (options.category && options.category !== 'All') params.set('category', options.category)
    const suffix = params.size ? `?${params}` : ''
    return request(`/products${suffix}`, { signal: options.signal })
  },
  createOrder(order) {
    return request('/orders', { method: 'POST', body: order })
  },
  validateAdminKey(adminKey) {
    return request('/admin/session', { method: 'POST', adminKey, body: {} })
  },
  getAdminProducts(adminKey) {
    return request('/admin/products', { adminKey })
  },
  createProduct(adminKey, product) {
    return request('/admin/products', { method: 'POST', adminKey, body: product })
  },
  updateProduct(adminKey, id, product) {
    return request(`/admin/products/${encodeURIComponent(id)}`, { method: 'PUT', adminKey, body: product })
  },
  deleteProduct(adminKey, id) {
    return request(`/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE', adminKey })
  },
  updateInventory(adminKey, id, stock) {
    return request(`/admin/products/${encodeURIComponent(id)}/inventory`, { method: 'PATCH', adminKey, body: { stock } })
  },
  getAdminOrders(adminKey) {
    return request('/admin/orders', { adminKey })
  },
  updateOrderStatus(adminKey, id, status) {
    return request(`/admin/orders/${encodeURIComponent(id)}/status`, { method: 'PATCH', adminKey, body: { status } })
  },
}
