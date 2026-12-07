import { useId, useState } from 'react'

export default function Filters({ tags, selected, onChange }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const id = useId()
  const toggle = tag => onChange(selected.includes(tag) ? selected.filter(value => value !== tag) : [...selected, tag])
  const matches = tags.filter(tag => tag.toLowerCase().includes(query.toLowerCase()))
  return <div className="filters" onKeyDown={event => {
    if (event.key === 'Escape' && open) { event.stopPropagation(); setOpen(false); event.currentTarget.querySelector('button').focus() }
  }}>
    <div className="filter-toolbar">
      <button className="button small-button" type="button" aria-controls={id} aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M1 2h14l-5.5 6.5V14l-3-1.5v-4z" /></svg> Filters{selected.length ? ' (' + selected.length + ')' : ''}
      </button>
      {open && <div id={id} className="filter-menu">
        <label><span className="sr-only">Caută tag-uri</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search tags" /></label>
        <div className="filter-options">{matches.map(tag => <label key={tag}><input type="checkbox" checked={selected.includes(tag)} onChange={() => toggle(tag)} />{tag}</label>)}</div>
        {!matches.length && <p>Niciun tag găsit.</p>}
        <button type="button" className="text-button" onClick={() => { onChange([]); setQuery('') }}>Clear filters</button>
      </div>}
    </div>
    {!!selected.length && <div className="selected-tags">{selected.map(tag => <button type="button" key={tag} onClick={() => toggle(tag)} aria-label={'Elimină filtrul ' + tag}>{tag} ×</button>)}</div>}
  </div>
}
