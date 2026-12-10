import { useCallback, useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { ToastContext } from "./contexts";

const ICONS = {
    success: CheckCircle2,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info,
};

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const removeToast = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const addToast = useCallback(
        (message, type = "info", title = "") => {
            const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            setToasts((prev) => [...prev, { id, message, type, title }]);
            setTimeout(() => {
                removeToast(id);
            }, 4200);
        },
        [removeToast]
    );

    const toast = {
        success: (msg, title = "Success") => addToast(msg, "success", title),
        error: (msg, title = "Error") => addToast(msg, "error", title),
        warning: (msg, title = "Attention") => addToast(msg, "warning", title),
        info: (msg, title = "Info") => addToast(msg, "info", title),
    };

    return (
        <ToastContext.Provider value={toast}>
            {children}
            <div className="toast-container" aria-live="polite" aria-atomic="true">
                {toasts.map((item) => {
                    const Icon = ICONS[item.type] || Info;
                    return (
                        <div key={item.id} className={`toast-item toast-${item.type}`}>
                            <div className="toast-icon">
                                <Icon size={18} />
                            </div>
                            <div className="toast-body">
                                {item.title && <div className="toast-title">{item.title}</div>}
                                <div className="toast-message">{item.message}</div>
                            </div>
                            <button
                                type="button"
                                className="toast-close"
                                onClick={() => removeToast(item.id)}
                                aria-label="Dismiss notification"
                            >
                                <X size={15} />
                            </button>
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
}
