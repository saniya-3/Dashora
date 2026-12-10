import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, Boxes, ClipboardList, LogOut, PackagePlus, RefreshCw, ShieldCheck, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import Footer from '../components/Footer.jsx'
import Logo from '../components/Logo.jsx'
import Photo from '../components/Photo.jsx'
import { categories } from '../data/categories.js'
import { api } from '../services/api.js'

const ADMIN_KEY_STORAGE = 'dashora-admin-key'
const orderStatuses = ['placed', 'confirmed', 'packing', 'out_for_delivery', 'delivered', 'cancelled']
const emptyProduct = { name: '', detail: '', category: 'Fruits', price: '', originalPrice: '', image: '', tag: '', stock: '0' }

function productIdFromName(name) {
  return name.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export default function AdminDashboard() {
  const [adminKey, setAdminKey] = useState(() => sessionStorage.getItem(ADMIN_KEY_STORAGE) || '')
  const [keyInput, setKeyInput] = useState('')
  const [authenticated, setAuthenticated] = useState(false)
  const [loading, setLoading] = useState(false)
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [stockDrafts, setStockDrafts] = useState({})
  const [productForm, setProductForm] = useState(emptyProduct)
  const [editingId, setEditingId] = useState('')
  const [activeTab, setActiveTab] = useState('catalogue')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadData = useCallback(async (key) => {
    setLoading(true)
    setError('')
    try {
      const [catalogue, orderList] = await Promise.all([
        api.getAdminProducts(key),
        api.getAdminOrders(key),
      ])
      setProducts(catalogue)
      setOrders(orderList)
      setStockDrafts(Object.fromEntries(catalogue.map((product) => [product.id, String(product.stock)])))
      setAuthenticated(true)
      return true
    } catch (loadError) {
      setAuthenticated(false)
      setError(loadError.message || 'Could not load admin data.')
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (adminKey) loadData(adminKey)
  }, [adminKey, loadData])

  async function signIn(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      await api.validateAdminKey(keyInput)
      sessionStorage.setItem(ADMIN_KEY_STORAGE, keyInput)
      setAdminKey(keyInput)
    } catch (loginError) {
      setError(loginError.message || 'Admin sign-in failed.')
      setLoading(false)
    }
  }

  function signOut() {
    sessionStorage.removeItem(ADMIN_KEY_STORAGE)
    setAdminKey('')
    setAuthenticated(false)
    setProducts([])
    setOrders([])
    setError('')
    setNotice('')
  }

  function startEdit(product) {
    setEditingId(product.id)
    setProductForm({
      name: product.name,
      detail: product.detail,
      category: product.category,
      price: String(product.price),
      originalPrice: product.originalPrice ? String(product.originalPrice) : '',
      image: product.image,
      tag: product.tag || '',
      stock: String(product.stock),
    })
    setError('')
    setNotice('')
  }

  function clearEditor() {
    setEditingId('')
    setProductForm(emptyProduct)
  }

  async function saveProduct(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    const product = {
      ...productForm,
      id: editingId || productIdFromName(productForm.name),
      price: Number(productForm.price),
      originalPrice: productForm.originalPrice ? Number(productForm.originalPrice) : undefined,
      stock: Number(productForm.stock),
    }

    try {
      if (editingId) await api.updateProduct(adminKey, editingId, product)
      else await api.createProduct(adminKey, product)
      clearEditor()
      setNotice(editingId ? 'Product details updated.' : 'Product added to the catalogue.')
      await loadData(adminKey)
    } catch (saveError) {
      setError(saveError.message || 'Product could not be saved.')
    }
  }

  async function deleteProduct(product) {
    setError('')
    setNotice('')
    try {
      await api.deleteProduct(adminKey, product.id)
      setNotice(`${product.name} removed from the catalogue.`)
      if (editingId === product.id) clearEditor()
      await loadData(adminKey)
    } catch (deleteError) {
      setError(deleteError.message || 'Product could not be removed.')
    }
  }

  async function saveStock(product) {
    setError('')
    setNotice('')
    if (stockDrafts[product.id] === '' || !Number.isSafeInteger(Number(stockDrafts[product.id])) || Number(stockDrafts[product.id]) < 0) {
      setError('Stock must be a whole number greater than or equal to zero.')
      return
    }
    try {
      const updated = await api.updateInventory(adminKey, product.id, Number(stockDrafts[product.id]))
      setProducts((current) => current.map((item) => item.id === updated.id ? updated : item))
      setNotice(`${product.name} inventory updated.`)
    } catch (stockError) {
      setError(stockError.message || 'Inventory could not be updated.')
    }
  }

  async function updateStatus(order, status) {
    setError('')
    setNotice('')
    try {
      await api.updateOrderStatus(adminKey, order.id, status)
      setNotice(`Order ${order.id} updated.`)
      await loadData(adminKey)
    } catch (statusError) {
      setError(statusError.message || 'Order status could not be updated.')
    }
  }

  return (
    <>
      <header className="checkout-header"><div className="checkout-header-inner"><Logo /><span className="checkout-secure"><span>STORE ADMIN</span><i>·</i> Catalogue & orders</span><Link className="back-link" to="/"><ArrowLeft size={16} /> View storefront</Link></div></header>
      <main className="admin-page content-width">
        {!authenticated ? (
          <section className="admin-login form-panel">
            <span className="admin-login-icon"><ShieldCheck size={23} /></span>
            <span className="section-kicker">AUTHORISED TEAM ONLY</span>
            <h1>Store admin</h1>
            <p>Enter the local admin key configured for the Dashora API.</p>
            <form onSubmit={signIn}>
              <label className="field-label">Admin key<input type="password" autoComplete="current-password" value={keyInput} onChange={(event) => setKeyInput(event.target.value)} placeholder="Enter your admin key" required /></label>
              {error && <p className="auth-error" role="alert">{error}</p>}
              <button className="button button-lime" type="submit" disabled={loading}>{loading ? 'Checking key…' : 'Open dashboard'} <ShieldCheck size={16} /></button>
            </form>
            <p className="admin-login-help">Local demo default: <code>local-demo-admin-key-change-before-deploy</code>. Configure a private key in your local <code>.env</code> before deployment.</p>
          </section>
        ) : (
          <>
            <div className="admin-heading"><div><span className="section-kicker">DASHORA OPERATIONS</span><h1>Store dashboard</h1><p>Keep the catalogue fresh and every order moving.</p></div><div className="admin-heading-actions"><button type="button" className="admin-icon-button" onClick={() => loadData(adminKey)} aria-label="Refresh dashboard"><RefreshCw size={16} /></button><button type="button" className="admin-signout" onClick={signOut}><LogOut size={15} /> Sign out</button></div></div>
            <div className="admin-stats"><div><span className="admin-stat-icon"><Boxes size={17} /></span><span><small>Active products</small><b>{products.filter((item) => item.active !== false).length}</b></span></div><div><span className="admin-stat-icon coral-stat"><ClipboardList size={17} /></span><span><small>All orders</small><b>{orders.length}</b></span></div><div><span className="admin-stat-icon blue-stat"><PackagePlus size={17} /></span><span><small>Items in stock</small><b>{products.reduce((sum, item) => sum + item.stock, 0)}</b></span></div></div>
            <div className="admin-tabs" role="tablist" aria-label="Admin dashboard sections"><button type="button" role="tab" aria-selected={activeTab === 'catalogue'} className={activeTab === 'catalogue' ? 'admin-tab active' : 'admin-tab'} onClick={() => setActiveTab('catalogue')}><Boxes size={15} /> Catalogue & inventory</button><button type="button" role="tab" aria-selected={activeTab === 'orders'} className={activeTab === 'orders' ? 'admin-tab active' : 'admin-tab'} onClick={() => setActiveTab('orders')}><ClipboardList size={15} /> Orders <span>{orders.length}</span></button></div>
            {error && <p className="admin-feedback admin-feedback-error" role="alert">{error}</p>}
            {notice && <p className="admin-feedback admin-feedback-success" role="status">{notice}</p>}
            {loading && <p className="admin-loading" role="status">Refreshing store data…</p>}
            {activeTab === 'catalogue' ? (
              <div className="admin-catalogue-layout">
                <section className="admin-table-panel form-panel"><div className="admin-panel-title"><div><h2>Product catalogue</h2><p>{products.length} items managed by your store</p></div><button type="button" className="button button-lime admin-add-button" onClick={() => { clearEditor(); setError(''); setNotice('') }}><PackagePlus size={15} /> Add product</button></div>
                  {products.length ? <div className="admin-products-list">{products.map((product) => <article className="admin-product-row" key={product.id}><Photo src={product.image} alt="" /><div className="admin-product-info"><strong>{product.name}</strong><span>{product.category} · ₹{product.price}</span><small>{product.stock === 0 ? 'Out of stock' : `${product.stock} in stock`}</small></div><label className="stock-editor"><span>On hand</span><input aria-label={`Stock for ${product.name}`} type="number" min="0" max="99999" value={stockDrafts[product.id] ?? product.stock} onChange={(event) => setStockDrafts((current) => ({ ...current, [product.id]: event.target.value }))} /><button type="button" onClick={() => saveStock(product)}>Save</button></label><div className="admin-product-actions"><button type="button" onClick={() => startEdit(product)}>Edit</button><button type="button" onClick={() => deleteProduct(product)}>Remove</button></div></article>)}</div> : <p className="admin-empty">No products in the catalogue. Add your first product.</p>}
                </section>
                <form className="form-panel admin-product-form" onSubmit={saveProduct}><div className="form-panel-title"><span className="step-number">✳</span><div><h2>{editingId ? 'Edit product' : 'Add a product'}</h2><p>Keep your neighbourhood picks up to date.</p></div>{editingId && <button type="button" className="admin-cancel-edit" onClick={clearEditor} aria-label="Cancel edit"><X size={17} /></button>}</div>
                  <label className="field-label">Product name<input required maxLength="100" value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value })} placeholder="e.g. Fresh mangoes" /></label>
                  <label className="field-label">Short details<input required maxLength="140" value={productForm.detail} onChange={(event) => setProductForm({ ...productForm, detail: event.target.value })} placeholder="1 kg · farm fresh" /></label>
                  <label className="field-label">Category<select value={productForm.category} onChange={(event) => setProductForm({ ...productForm, category: event.target.value })}>{categories.map((category) => <option key={category.name}>{category.name}</option>)}</select></label>
                  <div className="admin-form-row"><label className="field-label">Price (₹)<input type="number" min="1" step="1" required value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} placeholder="79" /></label><label className="field-label">Was (₹)<input type="number" min="1" step="1" value={productForm.originalPrice} onChange={(event) => setProductForm({ ...productForm, originalPrice: event.target.value })} placeholder="Optional" /></label></div>
                  <div className="admin-form-row"><label className="field-label">Starting stock<input type="number" min="0" max="99999" step="1" required value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: event.target.value })} /></label><label className="field-label">Badge<input maxLength="40" value={productForm.tag} onChange={(event) => setProductForm({ ...productForm, tag: event.target.value })} placeholder="Optional" /></label></div>
                  <label className="field-label">Image URL<input type="url" required value={productForm.image} onChange={(event) => setProductForm({ ...productForm, image: event.target.value })} placeholder="https://…" /></label>
                  <button className="button button-lime admin-save-product" type="submit">{editingId ? 'Save product' : 'Add to catalogue'} <PackagePlus size={15} /></button>
                </form>
              </div>
            ) : (
              <section className="form-panel admin-orders-panel"><div className="admin-panel-title"><div><h2>Order management</h2><p>Update order progress for the demo storefront.</p></div><span className="admin-order-total">{orders.length} total</span></div>
                {orders.length ? <div className="admin-orders-list">{orders.map((order) => <article className="admin-order-card" key={order.id}><div className="admin-order-top"><div><strong>{order.id}</strong><span>{new Date(order.placedAt).toLocaleString()}</span></div><b>₹{order.total}</b></div><div className="admin-order-customer"><strong>{order.customer.name}</strong><span>{order.customer.phone} · {order.customer.address}</span></div><div className="admin-order-items">{order.items.map((item) => <span key={item.id}>{item.name} × {item.quantity}</span>)}</div><label className="admin-status-label">Order status<select aria-label={`Status for order ${order.id}`} value={order.status} onChange={(event) => updateStatus(order, event.target.value)}>{orderStatuses.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select></label></article>)}</div> : <div className="admin-empty"><ClipboardList size={25} /><strong>No orders just yet</strong><span>Demo checkout orders will appear here.</span></div>}
              </section>
            )}
          </>
        )}
      </main>
      <Footer />
    </>
  )
}
