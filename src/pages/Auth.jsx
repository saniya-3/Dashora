import { useState } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Auth() {
  const location = useLocation()
  const navigate = useNavigate()
  const { signIn, register } = useAuth()
  const [mode, setMode] = useState('signin')
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  function changeMode(nextMode) {
    setMode(nextMode)
    setErrors({})
  }

  function validate() {
    const next = {}
    if (mode === 'register' && form.name.trim().length < 2) next.name = 'Enter your name (at least 2 characters).'
    if (!emailPattern.test(form.email.trim())) next.email = 'Enter a valid email address.'
    if (mode === 'register' && !/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(form.password)) {
      next.password = 'Use at least 8 characters, including a letter and a number.'
    } else if (mode === 'signin' && !form.password) {
      next.password = 'Enter your password.'
    }
    if (mode === 'register' && form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match.'
    return next
  }

  async function submit(event) {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setBusy(true)
    try {
      if (mode === 'register') {
        await register({ name: form.name, email: form.email, password: form.password })
      } else {
        await signIn({ email: form.email, password: form.password })
      }
      const destination = location.state?.from?.pathname || '/profile'
      navigate(destination, { replace: true })
    } catch (error) {
      setErrors({ form: error.message || 'We could not complete that request. Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <header className="auth-header"><Logo /><Link to="/" className="auth-back"><ArrowLeft size={15} /> Back to Dashora</Link></header>
      <div className="auth-layout">
        <section className="auth-story">
          <span className="section-kicker">GOOD TO HAVE YOU HERE</span>
          <h1>Your neighbourhood,<br /><span>a little closer.</span></h1>
          <p>Keep your details handy, make checkout a breeze, and get back to the good stuff faster.</p>
          <div className="auth-perk"><span>✳</span><div><b>Your Dashora, your way.</b><small>Manage your details whenever life changes.</small></div></div>
          <div className="auth-story-art"><img src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=950&q=85" alt="Fresh produce from the neighbourhood market" /><span>FRESH FINDS, CLOSE TO HOME</span></div>
        </section>

        <section className="auth-card">
          <div className="auth-tabs" role="tablist" aria-label="Account action">
            <button type="button" role="tab" aria-selected={mode === 'signin'} className={mode === 'signin' ? 'auth-tab active' : 'auth-tab'} onClick={() => changeMode('signin')}>Sign in</button>
            <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'auth-tab active' : 'auth-tab'} onClick={() => changeMode('register')}>Create account</button>
          </div>
          <div className="auth-card-title"><span className="section-kicker">{mode === 'register' ? 'A FRESH START' : 'WELCOME BACK'}</span><h2>{mode === 'register' ? 'Make yourself at home.' : 'Let’s get you back in.'}</h2><p>{mode === 'register' ? 'A few details and you’re all set.' : 'Sign in to pick up right where you left off.'}</p></div>
          <form onSubmit={submit} noValidate>
            {mode === 'register' && <label className="field-label">Full name<input autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Aanya Sharma" aria-invalid={Boolean(errors.name)} />{errors.name && <span className="field-error">{errors.name}</span>}</label>}
            <label className="field-label">Email address<input type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" aria-invalid={Boolean(errors.email)} />{errors.email && <span className="field-error">{errors.email}</span>}</label>
            <label className="field-label">Password<span className="password-field"><input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'} aria-invalid={Boolean(errors.password)} /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>{errors.password && <span className="field-error">{errors.password}</span>}</label>
            {mode === 'register' && <label className="field-label">Confirm password<input type="password" autoComplete="new-password" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} placeholder="Enter your password again" aria-invalid={Boolean(errors.confirmPassword)} />{errors.confirmPassword && <span className="field-error">{errors.confirmPassword}</span>}</label>}
            {errors.form && <p className="auth-error" role="alert">{errors.form}</p>}
            <button className="button button-lime auth-submit" type="submit" disabled={busy}>{busy ? 'One moment…' : mode === 'register' ? 'Create my account' : 'Sign in'} <ArrowRight size={17} /></button>
          </form>
          <div className="auth-safety"><ShieldCheck size={16} /><span>Demo account stored in this browser only. Don’t use a password you use elsewhere.</span></div>
          <p className="auth-switch">{mode === 'register' ? 'Already have a Dashora account?' : 'New around here?'} <button type="button" onClick={() => changeMode(mode === 'register' ? 'signin' : 'register')}>{mode === 'register' ? 'Sign in' : 'Create an account'}</button></p>
        </section>
      </div>
    </main>
  )
}
