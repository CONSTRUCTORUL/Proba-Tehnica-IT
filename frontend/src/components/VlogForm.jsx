import { useState } from 'react'
import { api } from '../api'

function UploadField({ name, label, accept }) {
  const [filename, setFilename] = useState('')
  return <>
    <label>
      <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m6 11 6-6a2 2 0 013 3l-7 7a3.5 3.5 0 01-5-5l8-8" /></svg>
      {label}<input className="sr-only" type="file" name={name} accept={accept} onChange={event => setFilename(event.target.files[0]?.name || '')} />
    </label>
    {filename && <small className="file-name">{filename}</small>}
  </>
}

export default function VlogForm({ vlog, onSaved }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    setError('')
    const data = new FormData(event.currentTarget)
    for (const key of ['video', 'image']) {
      const file = data.get(key)
      if (!file?.size) data.delete(key)
      else if (file.size > 50 * 1024 * 1024) return setError('Un fișier poate avea maximum 50 MB.')
    }
    setBusy(true)
    try {
      await api('/vlogs' + (vlog ? '/' + vlog.id : ''), { method: vlog ? 'PUT' : 'POST', body: data })
      onSaved()
    } catch (problem) {
      setError(problem.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="vlog-form" onSubmit={submit}>
      <div className="upload-fields">
        <UploadField name="video" label="Upload video" accept="video/mp4,video/webm" />
        <UploadField name="image" label="Upload image" accept="image/jpeg,image/png,image/webp" />
        <small>MP4 / WebM, JPG / PNG / WebP. Maximum 50 MB per file. Fișierele sunt opționale.</small>
      </div>
      <div className="vlog-fields">
        <label htmlFor="vlog-title">Video name</label>
        <input id="vlog-title" name="title" maxLength={100} defaultValue={vlog?.title || ''} required autoFocus />
        <label htmlFor="vlog-description">Description</label>
        <textarea id="vlog-description" name="description" rows={2} maxLength={3000} defaultValue={vlog?.description || ''} required />
        <label htmlFor="vlog-tags">Tags</label>
        <input id="vlog-tags" name="tags" defaultValue={vlog?.tags.join(', ') || ''} placeholder="IT, Travel, Gaming" maxLength={160} />
        <small>Separă tag-urile prin virgulă. Maximum 6 tag-uri.</small>
        {vlog && <small>Fișierele actuale sunt păstrate dacă nu alegi altele.</small>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button" type="submit" disabled={busy}>{busy ? 'Se salvează…' : vlog ? 'Save changes' : 'Post vlog'}</button>
      </div>
    </form>
  )
}
