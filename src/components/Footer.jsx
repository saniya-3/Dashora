import { Instagram, Mail, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import Logo from './Logo.jsx'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-about"><Logo light /><p>Freshness meets speed. Your everyday essentials, thoughtfully delivered in just 10 minutes.</p><div className="social-links"><a href="https://instagram.com" aria-label="Instagram"><Instagram size={18} /></a><a href="mailto:hello@dashora.example" aria-label="Email us"><Mail size={18} /></a></div></div>
        <div><h3>Explore</h3><Link to="/#shop">Shop all</Link><Link to="/#categories">Browse categories</Link><Link to="/checkout">Your basket</Link><Link to="/admin">Store admin</Link></div>
        <div><h3>Say hello</h3><a href="mailto:hello@dashora.example"><Mail size={15} /> hello@dashora.example</a><a href="tel:+918000000000"><Phone size={15} /> +91 80 0000 0000</a><span className="demo-note">Demo contact details</span></div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} Dashora. Made for your everyday.</span><span>Freshness, on your time.</span></div>
    </footer>
  )
}
