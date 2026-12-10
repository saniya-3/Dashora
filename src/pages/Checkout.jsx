import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Clock3, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import Footer from '../components/Footer.jsx'
import Logo from '../components/Logo.jsx'
import Photo from '../components/Photo.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { api } from '../services/api.js'

const DELIVERY_CHARGE = 25
const FREE_DELIVERY_AT = 299

export default function Checkout() {
  const cart = useCart()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', address: user?.address || '' })
  const [errors, setErrors] = useState({})
  const [orderError, setOrderError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (user) setForm((current) => ({
      name: current.name || user.name,
      phone: current.phone || user.phone,
      address: current.address || user.address,
    }))
  }, [user])

  const delivery = cart.items.length === 0 || cart.subtotal >= FREE_DELIVERY_AT ? 0 : DELIVERY_CHARGE
  const total = cart.subtotal + delivery

  async function submitOrder(event) {
    event.preventDefault()
    const nextErrors = {}
    if (form.name.trim().length < 2) nextErrors.name = 'Please enter your name.'
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) nextErrors.phone = 'Enter a valid 10-digit Indian mobile number.'
    if (form.address.trim().length < 10) nextErrors.address = 'Please enter a complete delivery address.'
    setErrors(nextErrors)
    setOrderError('')
    if (Object.keys(nextErrors).length || cart.items.length === 0 || submitting) return
    setSubmitting(true)
    try {
      const order = await api.createOrder({
        customer: { name: form.name.trim(), phone: form.phone.trim(), address: form.address.trim() },
        items: cart.items.map((item) => ({ productId: item.id, quantity: item.quantity })),
      })
      sessionStorage.setItem('dashora-last-order', JSON.stringify(order))
      cart.clear()
      navigate('/order-confirmation', { state: { order } })
    } catch (error) {
      setOrderError(error.message || 'We could not place the order. Your basket is still here; please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <header className="checkout-header"><div className="checkout-header-inner"><Logo /><span className="checkout-secure"><span>DEMO CHECKOUT</span><i>·</i> No payment required</span><Link className="back-link" to="/"><ArrowLeft size={16} /> Keep shopping</Link></div></header>
      <main className="checkout-page content-width">
        <div className="checkout-title"><span className="section-kicker">JUST A FEW LITTLE DETAILS</span><h1>Your basket, your way.</h1><p>One last step between you and the good stuff.</p></div>
        <div className="checkout-layout">
          <form className="checkout-form" onSubmit={submitOrder} noValidate>
            <section className="form-panel"><div className="form-panel-title"><span className="step-number">01</span><div><h2>Where should we find you?</h2><p>We'll bring your order right to your door.</p></div></div>
              <label className="field-label">Your name<input autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Aanya Sharma" />{errors.name && <span className="field-error">{errors.name}</span>}</label>
              <label className="field-label">Mobile number<div className="phone-input"><span>🇮🇳 +91</span><input autoComplete="tel-national" inputMode="numeric" maxLength="10" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value.replace(/\D/g, '') })} placeholder="10-digit mobile number" /></div>{errors.phone && <span className="field-error">{errors.phone}</span>}</label>
              <label className="field-label">Delivery address<textarea autoComplete="street-address" rows="3" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="House / flat, street, landmark, area..." />{errors.address && <span className="field-error">{errors.address}</span>}</label>
            </section>
            <section className="form-panel checkout-items"><div className="form-panel-title"><span className="step-number">02</span><div><h2>Your lovely picks</h2><p>{cart.count} {cart.count === 1 ? 'item' : 'items'} in your basket</p></div></div>
              {cart.items.length ? cart.items.map((item) => <div className="checkout-item" key={item.id}><Photo src={item.image} alt="" /><div className="checkout-item-copy"><strong>{item.name}</strong><span>{item.detail}</span><button type="button" className="remove-item" onClick={() => cart.remove(item.id)}><Trash2 size={13} /> Remove</button></div><div className="checkout-item-right"><b>₹{item.price * item.quantity}</b><div className="mini-quantity"><button type="button" onClick={() => cart.change(item.id, -1)} aria-label={`Remove one ${item.name}`}><Minus size={13} /></button><span>{item.quantity}</span><button type="button" onClick={() => cart.change(item.id, 1)} aria-label={`Add one ${item.name}`}><Plus size={13} /></button></div></div></div>) : <div className="checkout-empty"><ShoppingBag size={24} /><span>Your basket's taking a little breather.</span><Link to="/">Find something lovely <ArrowRight size={14} /></Link></div>}
            </section>
          </form>
          <aside className="order-summary"><span className="section-kicker">THE NUMBERS, NICE & SIMPLE</span><h2>Order summary</h2><div className="summary-line"><span>Item total</span><span>₹{cart.subtotal}</span></div><div className="summary-line"><span>Delivery fee</span><span>{delivery ? `₹${delivery}` : <b className="free-label">FREE</b>}</span></div>{delivery > 0 && <p className="free-delivery-note">Add ₹{FREE_DELIVERY_AT - cart.subtotal} more for free delivery.</p>}<div className="summary-total"><b>To pay</b><b>₹{total}</b></div><div className="delivery-estimate"><Clock3 size={17} /><span><b>At your door in 10 minutes</b><small>Freshness has places to be.</small></span></div>{orderError && <p className="auth-error" role="alert">{orderError}</p>}<button className="button button-lime place-order" onClick={submitOrder} disabled={!cart.items.length || submitting}>{submitting ? 'Placing order…' : 'Place demo order'} <ArrowRight size={17} /></button><p className="demo-disclaimer"><Check size={14} /> Demo only — no payment or delivery will be initiated.</p></aside>
        </div>
      </main>
      <Footer />
    </>
  )
}
