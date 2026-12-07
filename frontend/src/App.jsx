import { useEffect, useState } from 'react'
import { api } from './api'
import Vote from './components/Vote'
import Header from './components/Header'
import Footer from './components/Footer'
import Modal from './components/Modal'
import VlogForm from './components/VlogForm'
import Home from './pages/Home'
import Login from './pages/Login'
import SignUpPage from './pages/sign_up/SignUp'
import Vlogs from './pages/Vlogs'
import Profile from './pages/Profile'
import './App.css'

function currentPage() {
  const page = window.location.hash.slice(2)
  return ['vlogs', 'login', 'register', 'profile'].includes(page) ? page : 'home'
}

export default function App() {
  const [page, setPage] = useState(currentPage)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [revision, setRevision] = useState(0)
  const [detail, setDetail] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [voting, setVoting] = useState(null)

  useEffect(() => {
    function navigate() {
      setPage(currentPage())
      setDetail(null)
      setFormOpen(false)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    api('/auth/me').then(setUser).catch(error => {
      if (error.status !== 401) setNotice('Nu ne putem conecta la server. Pornește aplicația cu npm start.')
    }).finally(() => setLoading(false))
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => {
    const titles = { home: 'Home', vlogs: 'Vlogs', login: 'Login', register: 'Register', profile: 'Profile' }
    document.title = titles[page] + ' | Vlog IT'
  }, [page])

  function refresh() { setRevision(value => value + 1) }
  function loggedIn(person) {
    setUser(person)
    setNotice('')
    window.location.hash = '/profile'
  }
  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' })
      setUser(null)
      setDetail(null)
      setNotice('Te-ai deconectat.')
      window.location.hash = '/'
    } catch (error) { setNotice(error.message) }
  }
  async function openVlog(id) {
    try {
      setDetail(await api('/vlogs/' + id + '/view', { method: 'POST' }))
      refresh()
    } catch (error) { setNotice(error.message) }
  }
  async function like(vlog) {
    if (!user) {
      setDetail(null)
      setNotice('Autentifică-te pentru a vota vlogurile.')
      window.location.hash = '/login'
      return
    }
    setVoting(vlog.id)
    try {
      const updated = await api('/vlogs/' + vlog.id + '/like', { method: 'PUT', body: { liked: !vlog.liked } })
      if (detail?.id === vlog.id) setDetail(updated)
      refresh()
    } catch (error) { setNotice(error.message) }
    finally { setVoting(null) }
  }
  function edit(vlog) {
    setDetail(null)
    setEditing(vlog)
    setFormOpen(true)
  }
  async function remove(vlog) {
    if (!window.confirm('Ștergi vlogul „' + vlog.title + '”?')) return
    try {
      await api('/vlogs/' + vlog.id, { method: 'DELETE' })
      setDetail(null)
      setNotice('Vlogul a fost șters.')
      refresh()
    } catch (error) { setNotice(error.message) }
  }
  function saved() {
    setFormOpen(false)
    setEditing(null)
    setNotice('Vlogul a fost salvat.')
    refresh()
  }

  return (
    <>
      <Header page={page} user={user} onLogout={logout} />
      <main className={'main-content page-' + page} id="main-content">
        <div className="page-art" aria-hidden="true">
          <img className="art-turtle" src="/images/mascot.webp" alt="" />
          <img className="art-phone" src="/images/camera.webp" alt="" />
          <img className="art-people" src="/images/crew.webp" alt="" />
        </div>
        <div className="page-body">
          {notice && <div className="notice" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Închide mesajul">×</button></div>}
          {loading ? <p className="loading-message" role="status">Se încarcă…</p> : <>
            {page === 'home' && <Home user={user} />}
            {page === 'register' && <SignUpPage onRegistered={() => { setNotice('Contul a fost creat. Te poți autentifica.'); window.location.hash = '/login' }} />}
            {(page === 'login' || (page === 'profile' && !user)) && <Login onLogin={loggedIn} />}
            {page === 'vlogs' && <Vlogs revision={revision} onOpen={openVlog} onLike={like} voting={voting} />}
            {page === 'profile' && user && <Profile user={user} revision={revision} onCreate={() => { setEditing(null); setFormOpen(true) }} onOpen={openVlog} onLike={like} voting={voting} onEdit={edit} onDelete={remove} />}
          </>}
        </div>
      </main>
      <Footer />
      {formOpen && <Modal title={editing ? 'Edit vlog' : 'Post a vlog'} onClose={() => setFormOpen(false)}><VlogForm key={editing?.id || 'new'} vlog={editing} onSaved={saved} /></Modal>}
      {detail && <Modal detail title={detail.title} onClose={() => setDetail(null)}>
        {detail.video ? <video className="vlog-media" src={detail.video} poster={detail.image || undefined} controls preload="metadata" /> : detail.image ? <img className="vlog-media" src={detail.image} alt="" /> : <div className="no-media">Fără imagine sau videoclip</div>}
        <div className="detail-heading"><h2 id="modal-title">{detail.title}</h2><Vote vlog={detail} onLike={like} voting={voting} /></div>
        <p className="card-meta">{detail.views} views · {detail.author}</p>
        <p className="detail-description">{detail.description}</p>
        <div className="tag-list">{detail.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
        {!detail.video && <p className="card-meta">Acest vlog nu are un videoclip atașat.</p>}
        {user?.id === detail.user_id && <div className="card-actions"><button type="button" onClick={() => edit(detail)}>Edit</button><button type="button" onClick={() => remove(detail)}>Delete</button></div>}
      </Modal>}
    </>
  )
}
