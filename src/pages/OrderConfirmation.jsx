import { useEffect, useState } from 'react'
import { ArrowRight, Check, Clock3, MapPin, PackageCheck } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Footer from '../components/Footer.jsx'
import Logo from '../components/Logo.jsx'
import Photo from '../components/Photo.jsx'

export default function OrderConfirmation() {
  const location = useLocation()
  const navigate = useNavigate()
  const [order, setOrder] = useState(location.state?.order || null)

  useEffect(() => {
    if (!order) {
      try {
        const saved = JSON.parse(sessionStorage.getItem('dashora-last-order') || 'null')
        if (saved?.id && Array.isArray(saved.items)) setOrder(saved)
        else navigate('/', { replace: true })
      } catch {
        navigate('/', { replace: true })
      }
    }
  }, [navigate, order])

  if (!order) return null
  const customerName = typeof order.customer === 'string' ? order.customer : order.customer?.name
  const deliveryAddress = order.address || order.customer?.address

  return (
    <>
      <header className="checkout-header"><div className="checkout-header-inner"><Logo /><span className="checkout-secure"><span>ORDER CONFIRMED</span><i>·</i> Demo order</span><Link className="back-link" to="/"><span>Back to Dashora</span><ArrowRight size={16} /></Link></div></header>
      <main className="confirmation-page content-width">
        <div className="confirmation-card">
          <div className="confirmation-check"><Check size={32} /></div><span className="section-kicker">IT'S OFFICIALLY ON ITS WAY* </span><h1>Good things<br /><span>are coming.</span></h1><p className="confirmation-intro">Thanks, {customerName}! Your demo order is all set. Imagine the doorbell in about 10 minutes.</p>
          <div className="confirmation-meta"><div><span>YOUR DEMO ORDER</span><b>{order.id}</b></div><div><span>ESTIMATED ARRIVAL</span><b><Clock3 size={16} /> 10 minutes</b></div></div>
          <div className="confirmed-address"><MapPin size={17} /><div><b>Delivering to</b><span>{deliveryAddress}</span></div></div>
          <div className="confirmed-items"><h2>In your bag</h2>{order.items.map((item) => <div className="confirmed-item" key={item.id}><Photo src={item.image} alt="" /><span>{item.name} <small>× {item.quantity}</small></span><b>₹{item.price * item.quantity}</b></div>)}<div className="confirmed-total"><span>Total</span><b>₹{order.total}</b></div></div>
          <div className="demo-callout"><PackageCheck size={18} /><p><b>Just to be clear:</b> this is a demo order. No payment was taken and nothing is actually being delivered.</p></div>
          <Link className="button button-dark confirmation-cta" to="/">Back to the good stuff <ArrowRight size={17} /></Link>
        </div>
        <div className="confirmation-side"><div className="side-image"><Photo src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=85" alt="Fresh produce for your everyday" /></div><p>Fresh finds.<br /><b>Right on time.</b></p><span>*In the imaginary world of this demo, of course.</span></div>
      </main>
      <Footer />
    </>
  )
}
