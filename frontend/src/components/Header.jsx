import { useEffect, useRef, useState } from 'react'
import { Mark } from './Brand'

export default function Header({ page, user, onLogout }) {
  const [open, setOpen] = useState(false)
  const header = useRef(null)
  const toggle = useRef(null)
  useEffect(() => {
    if (!open) return
    const dismiss = event => {
      if (event.key === 'Escape') { setOpen(false); toggle.current?.focus() }
      else if (event.type === 'pointerdown' && !header.current?.contains(event.target)) setOpen(false)
    }
    const close = () => setOpen(false)
    window.addEventListener('keydown', dismiss)
    window.addEventListener('pointerdown', dismiss)
    window.addEventListener('hashchange', close)
    return () => {
      window.removeEventListener('keydown', dismiss)
      window.removeEventListener('pointerdown', dismiss)
      window.removeEventListener('hashchange', close)
    }
  }, [open])
  function link(path, label) {
    return <a href={'#/' + path} aria-current={page === path ? 'page' : undefined} onClick={() => setOpen(false)}>{label}</a>
  }
  return <header className="site-header" ref={header}>
    <a href="#/" className="brand" aria-label="Vlog IT — Home" onClick={() => setOpen(false)}>Vlog <Mark /></a>
    <button className="menu-toggle" ref={toggle} type="button" aria-label="Menu" aria-expanded={open} aria-controls="primary-nav" onClick={() => setOpen(!open)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M2 5h20M2 12h20M2 19h20" /></svg>
    </button>
    <nav id="primary-nav" aria-label="Navigare principală" className={open ? 'is-open' : ''}>
      {link('vlogs', 'Search')}
      {user ? <>{link('profile', 'Profil')}<button type="button" onClick={() => { setOpen(false); onLogout() }}>Logout</button></> : <>{link('login', 'Login')}{link('register', 'Register')}</>}
    </nav>
  </header>
}
