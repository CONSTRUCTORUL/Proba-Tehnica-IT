import { useRef } from 'react'

export default function Gallery({ children, label, className = '' }) {
  const track = useRef(null)
  function step(direction) {
    const row = track.current
    const cards = [...row.children]
    if (cards.length < 2) return
    const offset = card => card.getBoundingClientRect().left - row.getBoundingClientRect().left
    const current = cards.reduce((best, card, i) => Math.abs(offset(card)) < Math.abs(offset(cards[best])) ? i : best, 0)
    const next = (current + direction + cards.length) % cards.length
    row.scrollBy({ left: offset(cards[next]), behavior: 'instant' })
  }
  const button = (n, name) => <button type="button" className={'gallery-arrow ' + (n < 0 ? 'prev' : 'next')} onClick={() => step(n)} aria-label={name + ': ' + label}><svg viewBox="0 0 16 24" aria-hidden="true"><path d={n < 0 ? 'M12 3 3 12l9 9' : 'm4 3 9 9-9 9'} fill="none" stroke="currentColor" strokeWidth="2" /></svg></button>
  return <div className={'gallery ' + className}>
    {children.length > 1 && button(-1, 'Anterior')}
    <div className="vlog-grid" ref={track} aria-label={label} role="group">{children}</div>
    {children.length > 1 && button(1, 'Următor')}
  </div>
}
