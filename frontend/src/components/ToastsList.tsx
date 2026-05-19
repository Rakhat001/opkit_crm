import React from 'react';
import { useWebSocket } from '../context/WebSocketContext';
import { X, Sparkles, RefreshCw, Trash2 } from 'lucide-react';

export const ToastsList: React.FC = () => {
  const { toasts, removeToast } = useWebSocket();

  if (toasts.length === 0) return null;

  return (
    <div className="toasts-container">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type === 'deleted' ? 'deleted' : ''}`}>
          <div className="toast-icon-wrapper">
            {toast.type === 'created' && <Sparkles size={18} />}
            {toast.type === 'updated' && <RefreshCw size={18} className="spin-slow" />}
            {toast.type === 'deleted' && <Trash2 size={18} />}
          </div>

          <div className="toast-content">
            <div className="toast-title">{toast.title}</div>
            <div className="toast-message">{toast.message}</div>
          </div>

          <button className="toast-close" onClick={() => removeToast(toast.id)}>
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
};
