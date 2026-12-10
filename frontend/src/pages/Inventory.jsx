import { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
    AlertTriangle,
    CheckCircle2,
    Edit2,
    Loader2,
    Package,
    Plus,
    Search,
    Trash2,
} from "lucide-react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { Modal } from "../components/Modal";
import { PageHeader } from "../components/PageHeader";
import { useToast } from "../context/contexts";
import {
    extractErrorMessage,
    medicineService,
    phcService,
    stockService,
} from "../services/apiService";

const INITIAL_FORM = {
    phc: "",
    medicine: "",
    quantity: "0",
    min_level: "10",
};

function Inventory() {
    const toast = useToast();
    const outletContext = useOutletContext();
    const refreshAlerts = outletContext?.refreshAlerts;

    const [stocks, setStocks] = useState([]);
    const [centers, setCenters] = useState([]);
    const [medicines, setMedicines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [filterPhc, setFilterPhc] = useState("");
    const [lowStockOnly, setLowStockOnly] = useState(false);
    const [page, setPage] = useState(1);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [form, setForm] = useState(INITIAL_FORM);
    const [formErrors, setFormErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const fetchAll = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const params = {};
            if (filterPhc) params.phc_id = filterPhc;
            if (lowStockOnly) params.low_stock = "true";

            const [stockRes, phcRes, medRes] = await Promise.all([
                stockService.list(params),
                phcService.list(),
                medicineService.list(),
            ]);

            setStocks(Array.isArray(stockRes) ? stockRes : []);
            setCenters(Array.isArray(phcRes) ? phcRes : []);
            setMedicines(Array.isArray(medRes) ? medRes : []);
        } catch (err) {
            setError(extractErrorMessage(err, "Failed to load inventory."));
        } finally {
            setLoading(false);
        }
    }, [filterPhc, lowStockOnly]);

    useEffect(() => {
        let cancelled = false;
        const params = {};
        if (filterPhc) params.phc_id = filterPhc;
        if (lowStockOnly) params.low_stock = "true";

        Promise.all([
            stockService.list(params),
            phcService.list(),
            medicineService.list(),
        ])
            .then(([stockRes, phcRes, medRes]) => {
                if (cancelled) return;
                setStocks(Array.isArray(stockRes) ? stockRes : []);
                setCenters(Array.isArray(phcRes) ? phcRes : []);
                setMedicines(Array.isArray(medRes) ? medRes : []);
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(extractErrorMessage(err, "Failed to load inventory."));
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [filterPhc, lowStockOnly]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return stocks;
        return stocks.filter(
            (s) =>
                s.medicine_name?.toLowerCase().includes(q) ||
                s.phc_name?.toLowerCase().includes(q)
        );
    }, [stocks, search]);

    const openCreateModal = () => {
        setEditingItem(null);
        setForm({
            phc: centers[0]?.id ? String(centers[0].id) : "",
            medicine: medicines[0]?.id ? String(medicines[0].id) : "",
            quantity: "0",
            min_level: "10",
        });
        setFormErrors({});
        setModalOpen(true);
    };

    const openEditModal = (item) => {
        setEditingItem(item);
        setForm({
            phc: String(item.phc ?? ""),
            medicine: String(item.medicine ?? ""),
            quantity: String(item.quantity ?? 0),
            min_level: String(item.min_level ?? 10),
        });
        setFormErrors({});
        setModalOpen(true);
    };

    const validate = () => {
        const errs = {};
        if (!form.phc) errs.phc = "Select a PHC Center.";
        if (!form.medicine) errs.medicine = "Select a medicine.";
        const qty = Number(form.quantity);
        const min = Number(form.min_level);
        if (form.quantity === "" || Number.isNaN(qty) || qty < 0) {
            errs.quantity = "Quantity must be 0 or higher.";
        }
        if (form.min_level === "" || Number.isNaN(min) || min < 0) {
            errs.min_level = "Minimum level must be 0 or higher.";
        }
        setFormErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        setSubmitting(true);
        const payload = {
            phc: Number(form.phc),
            medicine: Number(form.medicine),
            quantity: Number(form.quantity),
            min_level: Number(form.min_level),
        };

        try {
            if (editingItem) {
                await stockService.update(editingItem.id, payload);
                toast.success("Inventory stock updated.");
            } else {
                await stockService.create(payload);
                toast.success("Stock entry created.");
            }
            setModalOpen(false);
            await fetchAll();
            refreshAlerts?.();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Unable to save stock item."));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await stockService.remove(deleteTarget.id);
            toast.success("Stock entry removed.");
            setDeleteTarget(null);
            await fetchAll();
            refreshAlerts?.();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to delete stock item."));
        } finally {
            setDeleting(false);
        }
    };

    const lowCount = useMemo(
        () => stocks.filter((s) => s.low_stock || s.quantity < s.min_level).length,
        [stocks]
    );

    const columns = [
        {
            key: "medicine_name",
            header: "Medicine",
            render: (row) => (
                <div className="cell-primary">
                    <span className="cell-title">
                        {row.medicine_name || `Medicine #${row.medicine}`}
                    </span>
                    <span className="cell-sub">Stock ID #{row.id}</span>
                </div>
            ),
        },
        {
            key: "phc_name",
            header: "PHC Center",
            render: (row) => row.phc_name || `PHC #${row.phc}`,
        },
        {
            key: "quantity",
            header: "Current Quantity",
            render: (row) => (
                <span className="qty-cell">{row.quantity}</span>
            ),
        },
        {
            key: "min_level",
            header: "Min Threshold",
        },
        {
            key: "low_stock",
            header: "Stock Health",
            render: (row) => {
                const isLow = row.low_stock ?? row.quantity < row.min_level;
                return isLow ? (
                    <span className="badge badge-amber">
                        <AlertTriangle size={13} /> Low Stock
                    </span>
                ) : (
                    <span className="badge badge-emerald">
                        <CheckCircle2 size={13} /> Healthy
                    </span>
                );
            },
        },
        {
            key: "updated_at",
            header: "Last Updated",
            render: (row) =>
                row.updated_at ? new Date(row.updated_at).toLocaleDateString() : "—",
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
                        title="Update stock"
                        onClick={() => openEditModal(row)}
                    >
                        <Edit2 size={15} />
                    </button>
                    <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        title="Delete stock item"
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
                title="Medicine Inventory"
                subtitle="Monitor real-time medicine stock levels and minimum thresholds per PHC"
                badge={`${lowCount} Low Stock`}
                actions={
                    <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                        <Plus size={17} />
                        Add Stock Entry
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
                            placeholder="Search by medicine or PHC center..."
                        />
                    </div>
                    <div className="toolbar-filters">
                        <select
                            className="filter-select"
                            value={filterPhc}
                            onChange={(e) => {
                                setFilterPhc(e.target.value);
                                setPage(1);
                            }}
                            aria-label="Filter by PHC Center"
                        >
                            <option value="">All PHC Centers</option>
                            {centers.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                        <label className="toggle-pill">
                            <input
                                type="checkbox"
                                checked={lowStockOnly}
                                onChange={(e) => {
                                    setLowStockOnly(e.target.checked);
                                    setPage(1);
                                }}
                            />
                            <span>Low Stock Only</span>
                        </label>
                    </div>
                </div>

                <DataTable
                    columns={columns}
                    data={filtered}
                    loading={loading}
                    page={page}
                    pageSize={8}
                    onPageChange={setPage}
                    emptyTitle="No inventory records found"
                    emptyDescription="Assign medicine stock quantities to PHC centers to monitor supply."
                    emptyAction={
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={openCreateModal}
                        >
                            <Package size={15} />
                            Add Stock Entry
                        </button>
                    }
                />
            </div>

            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingItem ? "Update Stock Level" : "Add PHC Stock Entry"}
                subtitle="Each PHC & medicine pair has one unique inventory entry."
            >
                <form onSubmit={handleSubmit} className="modal-form" noValidate>
                    <div className="form-grid-2">
                        <div className="form-group">
                            <label htmlFor="stk-phc">PHC Center *</label>
                            <select
                                id="stk-phc"
                                value={form.phc}
                                onChange={(e) => setForm({ ...form, phc: e.target.value })}
                            >
                                <option value="">Select PHC</option>
                                {centers.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                            {formErrors.phc && <span className="field-error">{formErrors.phc}</span>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="stk-med">Medicine *</label>
                            <select
                                id="stk-med"
                                value={form.medicine}
                                onChange={(e) => setForm({ ...form, medicine: e.target.value })}
                            >
                                <option value="">Select Medicine</option>
                                {medicines.map((m) => (
                                    <option key={m.id} value={m.id}>
                                        {m.name} ({m.unit})
                                    </option>
                                ))}
                            </select>
                            {formErrors.medicine && (
                                <span className="field-error">{formErrors.medicine}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="stk-qty">Current Quantity *</label>
                            <input
                                id="stk-qty"
                                type="number"
                                min="0"
                                value={form.quantity}
                                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                            />
                            {formErrors.quantity && (
                                <span className="field-error">{formErrors.quantity}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="stk-min">Minimum Alert Level *</label>
                            <input
                                id="stk-min"
                                type="number"
                                min="0"
                                value={form.min_level}
                                onChange={(e) => setForm({ ...form, min_level: e.target.value })}
                            />
                            {formErrors.min_level && (
                                <span className="field-error">{formErrors.min_level}</span>
                            )}
                        </div>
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
                            {editingItem ? "Save Stock" : "Create Entry"}
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                loading={deleting}
                title="Delete Stock Entry"
                message={`Remove stock tracking for "${deleteTarget?.medicine_name}" at "${deleteTarget?.phc_name}"?`}
            />
        </div>
    );
}

export default Inventory;

