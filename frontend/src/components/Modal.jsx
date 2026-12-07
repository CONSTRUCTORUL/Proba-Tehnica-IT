import { useEffect, useRef } from 'react'

export default function Modal({ title, children, onClose, detail = false }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])
  return <dialog ref={dialog} className={'modal blue-panel ' + (detail ? 'detail-modal' : 'form-modal')} aria-labelledby="modal-title" onCancel={onClose} onClick={event => {
    if (event.target !== dialog.current) return
    const box = event.target.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onClose()
  }}>
    <button className="close-button" type="button" onClick={onClose} aria-label="Închide">×</button>
    {!detail && <h2 id="modal-title" className="sr-only">{title}</h2>}
    {children}
  </dialog>
}
