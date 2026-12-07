import Vote from './Vote'

export default function VlogCard({ vlog, onOpen, onLike, voting, onEdit, onDelete }) {
  return <article className="vlog-card">
    <button type="button" className="cover-button" onClick={() => onOpen(vlog.id)} aria-label={'Deschide ' + vlog.title}>
      {vlog.image && <img src={vlog.image} alt="" loading="lazy" />}
      {(vlog.video || !vlog.image) && <svg className="play-symbol" viewBox="0 0 32 32" aria-hidden="true"><path d="m8 4 20 12L8 28z" fill="none" stroke="currentColor" strokeWidth="2" /></svg>}
    </button>
    <div className="card-title-row"><h3><button type="button" className="text-button" onClick={() => onOpen(vlog.id)}>{vlog.title}</button></h3><Vote vlog={vlog} onLike={onLike} voting={voting} /></div>
    <p className="card-meta">{vlog.views} views · {vlog.author}</p>
    {!!vlog.tags.length && <div className="tag-list" aria-label="Tag-uri">Tags: {vlog.tags.map(tag => <span key={tag}>{tag}</span>)}</div>}
    {onEdit && <div className="card-actions"><button type="button" onClick={() => onEdit(vlog)}>Edit</button><button type="button" onClick={() => onDelete(vlog)}>Delete</button></div>}
  </article>
}
