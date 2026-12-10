import { useCallback, useEffect, useMemo, useState } from "react";
import { Edit2, Loader2, Pill, Plus, Search, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { Modal } from "../components/Modal";
import { PageHeader } from "../components/PageHeader";
import { useToast } from "../context/contexts";
import { extractErrorMessage, medicineService } from "../services/apiService";

const INITIAL_FORM = {
    name: "",
    manufacturer: "",
    unit: "Tablet",
    description: "",
};

function Pharmacy() {
    const toast = useToast();

    const [medicines, setMedicines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [form, setForm] = useState(INITIAL_FORM);
    const [formErrors, setFormErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const fetchMedicines = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const res = await medicineService.list();
            setMedicines(Array.isArray(res) ? res : []);
        } catch (err) {
            setError(extractErrorMessage(err, "Failed to load medicines."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        medicineService
            .list()
            .then((res) => {
                if (!cancelled) setMedicines(Array.isArray(res) ? res : []);
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(extractErrorMessage(err, "Failed to load medicines."));
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return medicines;
        return medicines.filter(
            (m) =>
                m.name?.toLowerCase().includes(q) ||
                m.manufacturer?.toLowerCase().includes(q) ||
                m.unit?.toLowerCase().includes(q) ||
                m.description?.toLowerCase().includes(q)
        );
    }, [medicines, search]);

    const openCreateModal = () => {
        setEditingItem(null);
        setForm(INITIAL_FORM);
        setFormErrors({});
        setModalOpen(true);
    };

    const openEditModal = (item) => {
        setEditingItem(item);
        setForm({
            name: item.name || "",
            manufacturer: item.manufacturer || "",
            unit: item.unit || "Tablet",
            description: item.description || "",
        });
        setFormErrors({});
        setModalOpen(true);
    };

    const validate = () => {
        const errs = {};
        if (!form.name.trim()) errs.name = "Medicine name is required.";
        if (!form.manufacturer.trim()) errs.manufacturer = "Manufacturer is required.";
        if (!form.unit.trim()) errs.unit = "Unit is required.";
        setFormErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        setSubmitting(true);
        const payload = {
            name: form.name.trim(),
            manufacturer: form.manufacturer.trim(),
            unit: form.unit.trim(),
            description: form.description.trim() || null,
        };

        try {
            if (editingItem) {
                await medicineService.update(editingItem.id, payload);
                toast.success("Medicine updated.");
            } else {
                await medicineService.create(payload);
                toast.success("Medicine added to catalog.");
            }
            setModalOpen(false);
            await fetchMedicines();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Unable to save medicine."));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await medicineService.remove(deleteTarget.id);
            toast.success(`"${deleteTarget.name}" removed from catalog.`);
            setDeleteTarget(null);
            await fetchMedicines();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to delete medicine."));
        } finally {
            setDeleting(false);
        }
    };

    const columns = [
        {
            key: "name",
            header: "Medicine Name",
            render: (row) => (
                <div className="cell-primary">
                    <span className="cell-title">{row.name}</span>
                    <span className="cell-sub">ID #{row.id}</span>
                </div>
            ),
        },
        {
            key: "manufacturer",
            header: "Manufacturer",
        },
        {
            key: "unit",
            header: "Dispensing Unit",
            render: (row) => <span className="badge badge-blue">{row.unit}</span>,
        },
        {
            key: "description",
            header: "Description",
            render: (row) =>
                row.description ? (
                    <span className="truncate-cell">{row.description}</span>
                ) : (
                    <span className="text-muted">No description</span>
                ),
        },
        {
            key: "actions",
            header: "Actions",
            width: "120px",
            render: (row) => (
                <div className="row-actions">
                    <button
                        type="button"
                        className="icon-btn"
                        title="Edit medicine"
                        onClick={() => openEditModal(row)}
                    >
                        <Edit2 size={15} />
                    </button>
                    <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        title="Delete medicine"
                        onClick={() => setDeleteTarget(row)}
                    >
                        <Trash2 size={15} />
                    </button>
                </div>
            ),
        },
    ];

    return (
        <div className="page-container">
            <PageHeader
                title="Pharmacy Management"
                subtitle="Master catalog of approved medicines, manufacturers, and dispensing units"
                badge={`${medicines.length} Medicines`}
                actions={
                    <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                        <Plus size={17} />
                        Add Medicine
                    </button>
                }
            />

            {error && <div className="banner-error">{error}</div>}

            <div className="card">
                <div className="toolbar">
                    <div className="search-input-box">
                        <Search size={16} />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Search by medicine name, manufacturer, or unit..."
                        />
                    </div>
                </div>

                <DataTable
                    columns={columns}
                    data={filtered}
                    loading={loading}
                    page={page}
                    pageSize={8}
                    onPageChange={setPage}
                    emptyTitle="Medicine catalog is empty"
                    emptyDescription="Add medicines before assigning stock levels to PHC centers."
                    emptyAction={
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={openCreateModal}
                        >
                            <Pill size={15} />
                            Add Medicine
                        </button>
                    }
                />
            </div>

            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingItem ? "Edit Medicine" : "Add Medicine to Catalog"}
                subtitle="Specify medicine details for PHC pharmacy distribution."
            >
                <form onSubmit={handleSubmit} className="modal-form" noValidate>
                    <div className="form-group">
                        <label htmlFor="med-name">Medicine Name *</label>
                        <input
                            id="med-name"
                            type="text"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            placeholder="e.g., Paracetamol 500mg"
                        />
                        {formErrors.name && <span className="field-error">{formErrors.name}</span>}
                    </div>

                    <div className="form-grid-2">
                        <div className="form-group">
                            <label htmlFor="med-mfg">Manufacturer *</label>
                            <input
                                id="med-mfg"
                                type="text"
                                value={form.manufacturer}
                                onChange={(e) =>
                                    setForm({ ...form, manufacturer: e.target.value })
                                }
                                placeholder="e.g., Cipla Ltd."
                            />
                            {formErrors.manufacturer && (
                                <span className="field-error">{formErrors.manufacturer}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="med-unit">Unit *</label>
                            <input
                                id="med-unit"
                                type="text"
                                value={form.unit}
                                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                                placeholder="Tablet, Bottle, Vial..."
                            />
                            {formErrors.unit && (
                                <span className="field-error">{formErrors.unit}</span>
                            )}
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="med-desc">Description</label>
                        <textarea
                            id="med-desc"
                            rows={3}
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            placeholder="Usage notes, storage temperature, or dosage form"
                        />
                    </div>

                    <div className="modal-actions">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => setModalOpen(false)}
                            disabled={submitting}
                        >
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={submitting}>
                            {submitting && <Loader2 size={16} className="spin" />}
                            {editingItem ? "Save Changes" : "Add Medicine"}
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                loading={deleting}
                title="Delete Medicine"
                message={`Delete "${deleteTarget?.name}"? Associated inventory stock entries for this medicine will also be deleted.`}
            />
        </div>
    );
}

export default Pharmacy;
