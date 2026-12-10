import { useCallback, useEffect, useMemo, useState } from "react";
import { Edit2, Info, Loader2, Plus, Search, Stethoscope, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { Modal } from "../components/Modal";
import { PageHeader } from "../components/PageHeader";
import { useAuth, useToast } from "../context/contexts";
import { doctorService, extractErrorMessage } from "../services/apiService";

const INITIAL_FORM = {
    user: "",
    specialization: "",
    qualification: "",
    contact_number: "",
};

function Doctors() {
    const toast = useToast();
    const { user: currentUser } = useAuth();

    const [doctors, setDoctors] = useState([]);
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

    const fetchDoctors = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const res = await doctorService.list();
            setDoctors(Array.isArray(res) ? res : []);
        } catch (err) {
            setError(extractErrorMessage(err, "Failed to load doctors."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        doctorService
            .list()
            .then((res) => {
                if (!cancelled) setDoctors(Array.isArray(res) ? res : []);
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(extractErrorMessage(err, "Failed to load doctors."));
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
        if (!q) return doctors;
        return doctors.filter(
            (d) =>
                d.full_name?.toLowerCase().includes(q) ||
                d.username?.toLowerCase().includes(q) ||
                d.specialization?.toLowerCase().includes(q) ||
                d.qualification?.toLowerCase().includes(q) ||
                d.contact_number?.toLowerCase().includes(q)
        );
    }, [doctors, search]);

    const openCreateModal = () => {
        setEditingItem(null);
        setForm(INITIAL_FORM);
        setFormErrors({});
        setModalOpen(true);
    };

    const openEditModal = (item) => {
        setEditingItem(item);
        setForm({
            user: String(item.user ?? ""),
            specialization: item.specialization || "",
            qualification: item.qualification || "",
            contact_number: item.contact_number || "",
        });
        setFormErrors({});
        setModalOpen(true);
    };

    const validate = () => {
        const errs = {};
        if (!form.user || Number.isNaN(Number(form.user)) || Number(form.user) <= 0) {
            errs.user = "Valid User ID is required.";
        }
        if (!form.specialization.trim()) errs.specialization = "Specialization is required.";
        if (!form.qualification.trim()) errs.qualification = "Qualification is required.";
        if (!form.contact_number.trim()) errs.contact_number = "Contact number is required.";
        setFormErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        setSubmitting(true);
        const payload = {
            user: Number(form.user),
            specialization: form.specialization.trim(),
            qualification: form.qualification.trim(),
            contact_number: form.contact_number.trim(),
        };

        try {
            if (editingItem) {
                await doctorService.update(editingItem.id, payload);
                toast.success("Doctor profile updated.");
            } else {
                await doctorService.create(payload);
                toast.success("Doctor profile created.");
            }
            setModalOpen(false);
            await fetchDoctors();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Unable to save doctor profile."));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await doctorService.remove(deleteTarget.id);
            toast.success("Doctor profile removed.");
            setDeleteTarget(null);
            await fetchDoctors();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to delete doctor."));
        } finally {
            setDeleting(false);
        }
    };

    const columns = [
        {
            key: "name",
            header: "Doctor",
            render: (row) => (
                <div className="cell-primary">
                    <span className="cell-title">
                        Dr. {row.full_name || row.username || `User #${row.user}`}
                    </span>
                    <span className="cell-sub">
                        @{row.username || "unknown"} • User ID #{row.user}
                    </span>
                </div>
            ),
        },
        {
            key: "specialization",
            header: "Specialization",
            render: (row) => <span className="badge badge-blue">{row.specialization}</span>,
        },
        {
            key: "qualification",
            header: "Qualification",
        },
        {
            key: "contact_number",
            header: "Contact Number",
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
                        title="Edit doctor"
                        onClick={() => openEditModal(row)}
                    >
                        <Edit2 size={15} />
                    </button>
                    <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        title="Delete doctor"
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
                title="Doctor Management"
                subtitle="Manage medical officer profiles, specializations, and contact directories"
                badge={`${doctors.length} Doctors`}
                actions={
                    <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                        <Plus size={17} />
                        Add Doctor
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
                            placeholder="Search by doctor name, specialization, qualification..."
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
                    emptyTitle="No doctors found"
                    emptyDescription="Create a doctor profile linked to a registered user account."
                    emptyAction={
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={openCreateModal}
                        >
                            <Stethoscope size={15} />
                            Add Doctor Profile
                        </button>
                    }
                />
            </div>

            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingItem ? "Edit Doctor Profile" : "Add Doctor Profile"}
                subtitle="Links a registered Django user account to a clinical doctor profile."
            >
                <form onSubmit={handleSubmit} className="modal-form" noValidate>
                    <div className="info-callout">
                        <Info size={16} />
                        <span>
                            Each doctor profile links 1-to-1 to a Django User ID (your current User ID
                            is <strong>#{currentUser?.id}</strong>). Note: the backend does not expose
                            a user-listing API, so enter the target User ID directly.
                        </span>
                    </div>

                    <div className="form-grid-2">
                        <div className="form-group">
                            <label htmlFor="doc-user">User ID *</label>
                            <input
                                id="doc-user"
                                type="number"
                                min="1"
                                value={form.user}
                                onChange={(e) => setForm({ ...form, user: e.target.value })}
                                placeholder="e.g., 2"
                                disabled={Boolean(editingItem)}
                            />
                            {formErrors.user && <span className="field-error">{formErrors.user}</span>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="doc-contact">Contact Number *</label>
                            <input
                                id="doc-contact"
                                type="text"
                                maxLength={15}
                                value={form.contact_number}
                                onChange={(e) =>
                                    setForm({ ...form, contact_number: e.target.value })
                                }
                                placeholder="e.g., +91 9876543210"
                            />
                            {formErrors.contact_number && (
                                <span className="field-error">{formErrors.contact_number}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="doc-spec">Specialization *</label>
                            <input
                                id="doc-spec"
                                type="text"
                                value={form.specialization}
                                onChange={(e) =>
                                    setForm({ ...form, specialization: e.target.value })
                                }
                                placeholder="e.g., General Medicine, Pediatrics"
                            />
                            {formErrors.specialization && (
                                <span className="field-error">{formErrors.specialization}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="doc-qual">Qualification *</label>
                            <input
                                id="doc-qual"
                                type="text"
                                value={form.qualification}
                                onChange={(e) =>
                                    setForm({ ...form, qualification: e.target.value })
                                }
                                placeholder="e.g., MBBS, MD"
                            />
                            {formErrors.qualification && (
                                <span className="field-error">{formErrors.qualification}</span>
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
                            {editingItem ? "Save Changes" : "Create Doctor"}
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                loading={deleting}
                title="Delete Doctor Profile"
                message={`Delete Dr. ${deleteTarget?.full_name || deleteTarget?.username || deleteTarget?.id}?`}
            />
        </div>
    );
}

export default Doctors;
