import { useState } from 'react'
import { api } from '../api'
import InputField from './sign_up/input/input'
import emailImage from '../assets/Group.png'
import lockImage from '../assets/lokc.png'
import './sign_up/SignUp.css'

export default function Login({ onLogin }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const body = Object.fromEntries(new FormData(event.currentTarget))
    try {
      const user = await api('/auth/login', { method: 'POST', body })
      onLogin(user)
    } catch (problem) {
      setError(problem.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="auth-page">
      <section className="signup-container blue-panel" aria-labelledby="login-title">
        <h1 id="login-title">Bine ai revenit,<br /> influencer IT!</h1>
        <form onSubmit={submit}>
          <div className="inputs-wrapper">
            <InputField name="email" label="E-mail" type="email" image={emailImage} autoComplete="email" maxLength={254} required />
            <InputField name="password" label="Password" type="password" image={lockImage} autoComplete="current-password" required />
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button auth-submit" type="submit" disabled={busy}>{busy ? 'Se verifică…' : 'Log in'}</button>
        </form>
        <p className="auth-switch">Nu ai cont? <a href="#/register">Sign up</a></p>
      </section>
    </div>
  )
}
