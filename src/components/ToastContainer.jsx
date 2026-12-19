import { AlertCircle, CheckCircle2, Info } from 'lucide-react'
import { useAppData } from '../context/AppDataContext'

export default function ToastContainer() {
  const { toasts } = useAppData()
  if (!toasts.length) return null

  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.type}`}>
          {toast.type === 'error' ? (
            <AlertCircle size={18} />
          ) : toast.type === 'info' ? (
            <Info size={18} />
          ) : (
            <CheckCircle2 size={18} />
          )}
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  )
}
