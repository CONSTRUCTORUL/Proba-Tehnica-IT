import { useState } from 'react'
import { api } from '../../api'
import InputField from './input/input'
import nameImage from '../../assets/fullnameIcon.png'
import phoneImage from '../../assets/phone (1).png'
import emailImage from '../../assets/Group.png'
import lockImage from '../../assets/lokc.png'
import './SignUp.css'

export default function SignUpPage({ onRegistered }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    if (body.password !== body.confirmPassword) return setError('Parolele nu coincid.')
    setError('')
    setBusy(true)
    try {
      await api('/auth/register', { method: 'POST', body })
      onRegistered()
    } catch (problem) {
      setError(problem.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="auth-page">
      <section className="signup-container blue-panel" aria-labelledby="register-title">
        <h1 id="register-title">Pregătit să devii influencer IT?</h1>
        <form onSubmit={submit}>
          <div className="inputs-wrapper">
            <InputField name="name" label="Full name" image={nameImage} autoComplete="name" minLength={2} maxLength={80} required />
            <InputField name="phone" label="Telephone" type="tel" image={phoneImage} autoComplete="tel" minLength={7} maxLength={22} required />
            <InputField name="email" label="E-mail" type="email" image={emailImage} autoComplete="email" maxLength={254} required />
            <InputField name="password" label="Password" type="password" image={lockImage} autoComplete="new-password" minLength={8} required />
            <InputField name="confirmPassword" label="Confirm password" type="password" image={lockImage} autoComplete="new-password" minLength={8} required />
          </div>
          <p className="password-help">Minimum 8 caractere.</p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="button auth-submit" disabled={busy}>{busy ? 'Se creează contul…' : 'Sign up'}</button>
        </form>
        <p className="auth-switch">Ai deja cont? <a href="#/login">Log in</a></p>
      </section>
    </div>
  )
}
