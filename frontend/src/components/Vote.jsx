export default function Vote({ vlog, onLike, voting }) {
  return <button type="button" className={'like-button' + (vlog.liked ? ' liked' : '')} onClick={() => onLike(vlog)} disabled={voting === vlog.id} aria-pressed={Boolean(vlog.liked)} aria-label={(vlog.liked ? 'Retrage aprecierea: ' : 'Apreciază: ') + vlog.title}>
    <svg viewBox="0 0 20 24" aria-hidden="true"><path d="M7 17c0-3-4-4.1-4-9a7 7 0 1 1 14 0c0 4.9-4 6-4 9Z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" /><path d="M7 19h6m-5 2h4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>{vlog.likes}
  </button>
}
