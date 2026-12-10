import { AlertTriangle, Loader2 } from "lucide-react";
import { Modal } from "./Modal";

export function ConfirmDialog({
    isOpen,
    onClose,
    onConfirm,
    title = "Confirm Deletion",
    message = "Are you sure you want to delete this record? This action cannot be undone.",
    confirmLabel = "Delete",
    loading = false,
}) {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
            <div className="confirm-body">
                <div className="confirm-icon">
                    <AlertTriangle size={24} />
                </div>
                <p className="confirm-text">{message}</p>
            </div>
            <div className="modal-actions">
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={onClose}
                    disabled={loading}
                >
                    Cancel
                </button>
                <button
                    type="button"
                    className="btn btn-danger"
                    onClick={onConfirm}
                    disabled={loading}
                >
                    {loading && <Loader2 size={16} className="spin" />}
                    {loading ? "Deleting..." : confirmLabel}
                </button>
            </div>
        </Modal>
    );
}

