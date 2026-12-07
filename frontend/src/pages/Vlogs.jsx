import { useEffect, useState } from 'react'
import { api } from '../api'
import Filters from '../components/Filters'
import Gallery from '../components/Gallery'
import VlogCard from '../components/VlogCard'

export default function Vlogs({ revision, onOpen, onLike, voting }) {
  const [vlogs, setVlogs] = useState([])
  const [best, setBest] = useState([])
  const [tags, setTags] = useState([])
  const [selected, setSelected] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sidebarError, setSidebarError] = useState('')
  useEffect(() => {
    let active = true
    const query = new URLSearchParams({ search, tags: selected.join(',') })
    api('/vlogs?' + query).then(posts => {
      if (active) { setVlogs(posts); setError('') }
    }).catch(problem => { if (active) setError(problem.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [revision, search, selected])
  useEffect(() => {
    let active = true
    Promise.all([api('/leaderboard'), api('/tags')]).then(([leaders, labels]) => {
      if (active) { setBest(leaders); setTags(labels.map(tag => tag.name)); setSidebarError('') }
    }).catch(problem => { if (active) setSidebarError(problem.message) })
    return () => { active = false }
  }, [revision])
  const card = vlog => <VlogCard key={vlog.id} vlog={vlog} onOpen={onOpen} onLike={onLike} voting={voting} />
  return <div className="page-content">
    <div className="search-box">
      <label className="sr-only" htmlFor="vlog-search">Caută vloguri</label>
      <input id="vlog-search" type="search" value={search} onChange={event => { setLoading(true); setSearch(event.target.value) }} placeholder="Search" maxLength={100} />
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="6.5" /><path d="m15 15 6 6" /></svg>
    </div>
    {(error || sidebarError) && <p className="page-error" role="alert">{error || sidebarError}</p>}
    <div className="vlogs-layout">
      <section className="feed blue-panel" aria-labelledby="feed-title">
        <h1 id="feed-title">VLOGURI IT</h1>
        <Filters tags={tags} selected={selected} onChange={values => { setLoading(true); setSelected(values) }} />
        <p className="sr-only results-status" role="status">{loading ? 'Se încarcă vlogurile…' : vlogs.length + ' vloguri'}</p>
        {!loading && !error && !vlogs.length && <p className="empty-message">Nu am găsit vloguri. Încearcă altă căutare sau elimină filtrele.</p>}
        <Gallery label="Vloguri IT">{vlogs.map(card)}</Gallery>
      </section>
      <aside className="leaderboard" aria-labelledby="leaderboard-title"><h2 id="leaderboard-title">MOST LIKED</h2>
        {best.length ? <Gallery label="Most liked">{best.map(card)}</Gallery> : <p className="empty-message">Primul vlog poate fi al tău.</p>}
      </aside>
    </div>
  </div>
}
