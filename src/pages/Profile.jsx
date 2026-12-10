import { useState } from 'react'
import { ArrowLeft, Check, LogOut, MapPin, ShieldCheck, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import Footer from '../components/Footer.jsx'
import Logo from '../components/Logo.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function Profile() {
  const { user, updateProfile, signOut } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: user.name, phone: user.phone, address: user.address })
  const [errors, setErrors] = useState({})
  const [saved, setSaved] = useState(false)

  function submit(event) {
    event.preventDefault()
    const next = {}
    if (form.name.trim().length < 2) next.name = 'Enter your name (at least 2 characters).'
    if (form.phone && !/^[6-9]\d{9}$/.test(form.phone.trim())) next.phone = 'Enter a valid 10-digit Indian mobile number.'
    if (form.address && form.address.trim().length < 10) next.address = 'Enter a complete address, or leave this field blank.'
    setErrors(next)
    setSaved(false)
    if (Object.keys(next).length) return

    try {
      updateProfile(form)
      setSaved(true)
    } catch (error) {
      setErrors({ form: error.message || 'Your profile could not be saved.' })
    }
  }

  function handleSignOut() {
    signOut()
    navigate('/', { replace: true })
  }

  return (
    <>
      <header className="checkout-header"><div className="checkout-header-inner"><Logo /><span className="checkout-secure"><span>YOUR DASHORA ACCOUNT</span></span><Link className="back-link" to="/"><ArrowLeft size={16} /> Back to shop</Link></div></header>
      <main className="profile-page content-width">
        <div className="profile-heading"><span className="profile-avatar"><UserRound size={23} /></span><div><span className="section-kicker">A LITTLE SPACE THAT'S YOURS</span><h1>Your profile</h1><p>Keep your details fresh for your next quick shop.</p></div></div>
        <div className="profile-layout">
          <aside className="profile-side"><span className="profile-side-icon"><UserRound size={20} /></span><strong>{user.name}</strong><span>{user.email}</span><div><ShieldCheck size={15} /> Signed in on this device</div><button type="button" className="profile-signout" onClick={handleSignOut}><LogOut size={15} /> Sign out</button></aside>
          <form className="form-panel profile-form" onSubmit={submit} noValidate>
            <div className="form-panel-title"><span className="step-number">01</span><div><h2>Your everyday details</h2><p>We’ll use these to make checkout a little quicker.</p></div></div>
            <label className="field-label">Full name<input autoComplete="name" value={form.name} onChange={(event) => { setForm({ ...form, name: event.target.value }); setSaved(false) }} aria-invalid={Boolean(errors.name)} />{errors.name && <span className="field-error">{errors.name}</span>}</label>
            <label className="field-label">Email address<input type="email" value={user.email} readOnly aria-readonly="true" /><span className="field-hint">Email is your sign-in ID and can’t be changed in this demo.</span></label>
            <label className="field-label">Mobile number<div className="phone-input"><span>🇮🇳 +91</span><input autoComplete="tel-national" inputMode="numeric" maxLength="10" value={form.phone} onChange={(event) => { setForm({ ...form, phone: event.target.value.replace(/\D/g, '') }); setSaved(false) }} placeholder="Add a 10-digit number" aria-invalid={Boolean(errors.phone)} /></div>{errors.phone && <span className="field-error">{errors.phone}</span>}</label>
            <label className="field-label">Default delivery address<span className="address-field"><MapPin size={16} /><textarea autoComplete="street-address" rows="3" value={form.address} onChange={(event) => { setForm({ ...form, address: event.target.value }); setSaved(false) }} placeholder="House / flat, street, landmark, area..." aria-invalid={Boolean(errors.address)} /></span>{errors.address && <span className="field-error">{errors.address}</span>}</label>
            {errors.form && <p className="auth-error" role="alert">{errors.form}</p>}
            {saved && <p className="profile-success" role="status"><Check size={16} /> Your profile details are saved.</p>}
            <div className="profile-actions"><button className="button button-lime" type="submit">Save changes <Check size={16} /></button><button type="button" className="profile-signout-mobile" onClick={handleSignOut}><LogOut size={15} /> Sign out</button></div>
            <p className="profile-privacy"><ShieldCheck size={15} /> Demo profile data stays in this browser. Use placeholder details only.</p>
          </form>
        </div>
      </main>
      <Footer />
    </>
  )
}
