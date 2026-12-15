import { useState } from 'react'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'

export default function Login() {
  const { login, loading } = useAuth()
  const [credentials, setCredentials] = useState({ username: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    try { await login(credentials) } catch (e) { setError(e.message) }
  }

  return (
    <main className="login-page">
      <section className="login-brand">
        <div className="login-brand-inner">
          <div className="brand-logo"><ShieldCheck size={30} /></div>
          <h1>IT Support Desk</h1><p>Reliable support for every workplace request.</p>
          <div className="login-feature"><span>01</span><div><strong>Fast ticket intake</strong><small>Clear requests, accurate routing</small></div></div>
          <div className="login-feature"><span>02</span><div><strong>Accountable resolution</strong><small>Track ownership and progress</small></div></div>
        </div>
      </section>
      <section className="login-panel">
        <form className="login-card" onSubmit={submit}>
          <div className="login-heading"><span>Welcome back</span><h2>Sign in to your account</h2></div>
          {error && <div className="form-error">{error}</div>}
          <label>Username<input autoComplete="username" value={credentials.username} onChange={(e) => setCredentials({ ...credentials, username: e.target.value })} placeholder="Enter your username" required /></label>
          <label>Password<div className="password-field"><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={credentials.password} onChange={(e) => setCredentials({ ...credentials, password: e.target.value })} placeholder="Enter your password" required /><button type="button" aria-label="Toggle password" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
          <button className="btn primary login-button" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</button>
        </form>
      </section>
    </main>
  )
}
