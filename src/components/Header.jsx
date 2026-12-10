import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock3, MapPin, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import Logo from './Logo.jsx'

export default function Header({ query, onSearch }) {
  const { count } = useCart()
  const { user } = useAuth()
  const [searchOpen, setSearchOpen] = useState(false)
  const [location, setLocation] = useState('Indiranagar')
  const [locationOpen, setLocationOpen] = useState(false)

  return (
    <header className="site-header">
      <div className="header-inner">
        <Logo />
        <div className="location-picker">
          <button className="location-pill" type="button" aria-label={`Delivery location: ${location}, Bengaluru`} aria-expanded={locationOpen} onClick={() => setLocationOpen((open) => !open)}>
            <MapPin size={17} />
            <span><small>Delivering to</small><strong>{location}, Bengaluru</strong></span>
          </button>
          {locationOpen && <div className="location-menu"><span>Choose your neighbourhood</span>{['Indiranagar', 'Koramangala', 'HSR Layout'].map((area) => <button type="button" key={area} onClick={() => { setLocation(area); setLocationOpen(false) }}><MapPin size={14} />{area}{location === area && <b>Selected</b>}</button>)}</div>}
        </div>
        <form className={`search-box ${searchOpen ? 'search-open' : ''}`} onSubmit={(event) => event.preventDefault()}>
          <Search size={19} />
          <input value={query} onChange={(event) => onSearch(event.target.value)} placeholder="Search milk, fruit, snacks..." aria-label="Search products" />
          {query && <button type="button" className="clear-search" onClick={() => onSearch('')} aria-label="Clear search"><X size={16} /></button>}
        </form>
        <div className="delivery-pill"><Clock3 size={17} /><span><b>10 min</b><small>delivery</small></span></div>
        <button className="icon-button mobile-search" onClick={() => setSearchOpen((open) => !open)} aria-label="Show search"><Search size={20} /></button>
        <Link className="profile-button" to={user ? '/profile' : '/auth'} aria-label={user ? `Profile for ${user.name}` : 'Sign in or create an account'} title={user ? 'Your profile' : 'Sign in'}><UserRound size={19} /><span>{user ? 'Profile' : 'Sign in'}</span></Link>
        <Link className="cart-button" to="/checkout" aria-label={`Cart with ${count} items`}><ShoppingBag size={19} /><span>Cart</span><b className="cart-count">{count}</b></Link>
      </div>
    </header>
  )
}
