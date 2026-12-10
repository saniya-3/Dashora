import { Navigate, Route, Routes } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Checkout from './pages/Checkout.jsx'
import OrderConfirmation from './pages/OrderConfirmation.jsx'
import Auth from './pages/Auth.jsx'
import Profile from './pages/Profile.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import { useAuth } from './context/AuthContext.jsx'

function ProfileRoute() {
  const { user, loading } = useAuth()
  if (loading) return <div className="route-loading" role="status">Loading your account…</div>
  return user ? <Profile /> : <Navigate to="/auth" replace state={{ from: { pathname: '/profile' } }} />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/order-confirmation" element={<OrderConfirmation />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/profile" element={<ProfileRoute />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="*" element={<Home />} />
    </Routes>
  )
}
