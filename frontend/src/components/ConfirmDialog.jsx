import { X } from 'lucide-react'

export default function ConfirmDialog({ open, title, children, confirmLabel = 'Confirm', tone = 'primary', onConfirm, onClose, loading }) {
  if (!open) return null
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="modal-header"><h3>{title}</h3><button className="icon-button" onClick={onClose}><X size={18} /></button></div>
        <div className="modal-body">{children}</div>
        <div className="modal-footer">
          <button className="btn secondary" onClick={onClose}>Cancel</button>
          <button className={`btn ${tone}`} disabled={loading} onClick={onConfirm}>{loading ? 'Please wait...' : confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
