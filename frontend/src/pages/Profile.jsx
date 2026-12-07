import { useEffect, useState } from 'react'
import { api } from '../api'
import Filters from '../components/Filters'
import VlogCard from '../components/VlogCard'

export default function Profile({ user, revision, onCreate, onOpen, onLike, voting, onEdit, onDelete }) {
  const [vlogs, setVlogs] = useState([])
  const [selected, setSelected] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    api('/profile').then(data => { if (active) { setVlogs(data.vlogs); setError('') } }).catch(problem => { if (active) setError(problem.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [revision])
  const visible = selected.length ? vlogs.filter(vlog => vlog.tags.some(tag => selected.includes(tag))) : vlogs
  const tags = [...new Set(vlogs.flatMap(vlog => vlog.tags))].sort()
  return <div className="page-content"><section className="profile blue-panel" aria-labelledby="profile-title">
    <div className="profile-person"><span className="avatar" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span><div><h1 id="profile-title">{user.name}</h1><p>{user.email}</p><p>{user.phone}</p></div></div>
    <div className="profile-toolbar"><button className="button small-button" type="button" onClick={onCreate}>Post a vlog</button><h2>My Vlogs</h2><Filters tags={tags} selected={selected} onChange={setSelected} /></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {loading ? <p role="status">Se încarcă vlogurile…</p> : !error && !visible.length && <p className="empty-message">{vlogs.length ? 'Niciun vlog cu aceste tag-uri.' : 'Nu ai postat încă niciun vlog. Apasă „Post a vlog” pentru a începe.'}</p>}
    <div className="vlog-grid profile-grid">{visible.map(vlog => <VlogCard key={vlog.id} vlog={vlog} onOpen={onOpen} onLike={onLike} voting={voting} onEdit={onEdit} onDelete={onDelete} />)}</div>
  </section></div>
}
