import { useCallback, useEffect, useMemo, useState } from "react";
import { Building2, Edit2, Loader2, MapPin, Plus, Search, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { Modal } from "../components/Modal";
import { PageHeader } from "../components/PageHeader";
import { useToast } from "../context/contexts";
import { extractErrorMessage, phcService } from "../services/apiService";

const INITIAL_FORM = {
    name: "",
    location: "",
    district: "",
    contact_info: "",
};

function PHCCenters() {
    const toast = useToast();

    const [centers, setCenters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [filterDistrict, setFilterDistrict] = useState("");
    const [page, setPage] = useState(1);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [form, setForm] = useState(INITIAL_FORM);
    const [formErrors, setFormErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const fetchCenters = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const res = await phcService.list();
            setCenters(Array.isArray(res) ? res : []);
        } catch (err) {
            setError(extractErrorMessage(err, "Failed to load PHC centers."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        phcService
            .list()
            .then((res) => {
                if (!cancelled) setCenters(Array.isArray(res) ? res : []);
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(extractErrorMessage(err, "Failed to load PHC centers."));
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const districts = useMemo(() => {
        const set = new Set(centers.map((c) => c.district).filter(Boolean));
        return Array.from(set).sort();
    }, [centers]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return centers.filter((c) => {
            if (filterDistrict && c.district !== filterDistrict) return false;
            if (!q) return true;
            return (
                c.name?.toLowerCase().includes(q) ||
                c.location?.toLowerCase().includes(q) ||
                c.district?.toLowerCase().includes(q) ||
                c.contact_info?.toLowerCase().includes(q)
            );
        });
    }, [centers, search, filterDistrict]);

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
            location: item.location || "",
            district: item.district || "",
            contact_info: item.contact_info || "",
        });
        setFormErrors({});
        setModalOpen(true);
    };

    const validate = () => {
        const errs = {};
        if (!form.name.trim()) errs.name = "Center name is required.";
        if (!form.location.trim()) errs.location = "Location is required.";
        if (!form.district.trim()) errs.district = "District is required.";
        setFormErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        setSubmitting(true);
        const payload = {
            name: form.name.trim(),
            location: form.location.trim(),
            district: form.district.trim(),
            contact_info: form.contact_info.trim() || null,
        };

        try {
            if (editingItem) {
                await phcService.update(editingItem.id, payload);
                toast.success("PHC Center updated.");
            } else {
                await phcService.create(payload);
                toast.success("New PHC Center added.");
            }
            setModalOpen(false);
            await fetchCenters();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Unable to save PHC Center."));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await phcService.remove(deleteTarget.id);
            toast.success(`PHC Center "${deleteTarget.name}" deleted.`);
            setDeleteTarget(null);
            await fetchCenters();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to delete PHC Center."));
        } finally {
            setDeleting(false);
        }
    };

    const columns = [
        {
            key: "name",
            header: "Center Name",
            render: (row) => (
                <div className="cell-primary">
                    <span className="cell-title">{row.name}</span>
                    <span className="cell-sub">Center ID #{row.id}</span>
                </div>
            ),
        },
        {
            key: "location",
            header: "Location",
            render: (row) => (
                <span className="cell-inline">
                    <MapPin size={14} className="text-muted" />
                    {row.location}
                </span>
            ),
        },
        {
            key: "district",
            header: "District",
            render: (row) => <span className="badge badge-teal">{row.district}</span>,
        },
        {
            key: "contact_info",
            header: "Contact Info",
            render: (row) => row.contact_info || <span className="text-muted">Not specified</span>,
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
                        title="Edit PHC Center"
                        onClick={() => openEditModal(row)}
                    >
                        <Edit2 size={15} />
                    </button>
                    <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        title="Delete PHC Center"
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
                title="PHC Center Management"
                subtitle="Directory of Primary Health Centres, districts, and operational contact points"
                badge={`${centers.length} Centers`}
                actions={
                    <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                        <Plus size={17} />
                        Add PHC Center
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
                            placeholder="Search by center name, location, or district..."
                        />
                    </div>
                    <div className="toolbar-filters">
                        <select
                            className="filter-select"
                            value={filterDistrict}
                            onChange={(e) => {
                                setFilterDistrict(e.target.value);
                                setPage(1);
                            }}
                            aria-label="Filter by District"
                        >
                            <option value="">All Districts</option>
                            {districts.map((d) => (
                                <option key={d} value={d}>
                                    {d}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <DataTable
                    columns={columns}
                    data={filtered}
                    loading={loading}
                    page={page}
                    pageSize={8}
                    onPageChange={setPage}
                    emptyTitle="No PHC Centers configured"
                    emptyDescription="Add Primary Health Centres before enrolling patients and inventory."
                    emptyAction={
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={openCreateModal}
                        >
                            <Building2 size={15} />
                            Add PHC Center
                        </button>
                    }
                />
            </div>

            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingItem ? "Edit PHC Center" : "Add PHC Center"}
                subtitle="Enter facility details for the Primary Health Centre."
            >
                <form onSubmit={handleSubmit} className="modal-form" noValidate>
                    <div className="form-group">
                        <label htmlFor="phc-name">Center Name *</label>
                        <input
                            id="phc-name"
                            type="text"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            placeholder="e.g., Central Sector PHC"
                        />
                        {formErrors.name && <span className="field-error">{formErrors.name}</span>}
                    </div>

                    <div className="form-grid-2">
                        <div className="form-group">
                            <label htmlFor="phc-location">Location / Town *</label>
                            <input
                                id="phc-location"
                                type="text"
                                value={form.location}
                                onChange={(e) => setForm({ ...form, location: e.target.value })}
                                placeholder="e.g., Sector 4, Main Road"
                            />
                            {formErrors.location && (
                                <span className="field-error">{formErrors.location}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="phc-district">District *</label>
                            <input
                                id="phc-district"
                                type="text"
                                value={form.district}
                                onChange={(e) => setForm({ ...form, district: e.target.value })}
                                placeholder="e.g., Pune"
                            />
                            {formErrors.district && (
                                <span className="field-error">{formErrors.district}</span>
                            )}
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="phc-contact">Contact Information</label>
                        <textarea
                            id="phc-contact"
                            rows={2}
                            value={form.contact_info}
                            onChange={(e) => setForm({ ...form, contact_info: e.target.value })}
                            placeholder="Phone, emergency desk, or email"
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
                            {editingItem ? "Save Changes" : "Create Center"}
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                loading={deleting}
                title="Delete PHC Center"
                message={`Delete "${deleteTarget?.name}"? Patients and inventory linked to this center will also be deleted.`}
            />
        </div>
    );
}

export default PHCCenters;
