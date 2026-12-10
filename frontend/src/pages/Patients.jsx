import { useCallback, useEffect, useMemo, useState } from "react";
import { Edit2, Loader2, Plus, Search, Trash2, Users } from "lucide-react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { Modal } from "../components/Modal";
import { PageHeader } from "../components/PageHeader";
import { useToast } from "../context/contexts";
import {
    extractErrorMessage,
    patientService,
    phcService,
} from "../services/apiService";

const INITIAL_FORM = {
    phc: "",
    name: "",
    age: "",
    gender: "MALE",
    contact: "",
    address: "",
};

function Patients() {
    const toast = useToast();

    const [patients, setPatients] = useState([]);
    const [centers, setCenters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [filterPhc, setFilterPhc] = useState("");
    const [filterGender, setFilterGender] = useState("");
    const [page, setPage] = useState(1);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [form, setForm] = useState(INITIAL_FORM);
    const [formErrors, setFormErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const [patientsRes, centersRes] = await Promise.all([
                patientService.list(),
                phcService.list(),
            ]);
            setPatients(Array.isArray(patientsRes) ? patientsRes : []);
            setCenters(Array.isArray(centersRes) ? centersRes : []);
        } catch (err) {
            setError(extractErrorMessage(err, "Failed to load patients."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        Promise.all([patientService.list(), phcService.list()])
            .then(([patientsRes, centersRes]) => {
                if (cancelled) return;
                setPatients(Array.isArray(patientsRes) ? patientsRes : []);
                setCenters(Array.isArray(centersRes) ? centersRes : []);
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(extractErrorMessage(err, "Failed to load patients."));
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const phcMap = useMemo(() => {
        const map = {};
        centers.forEach((c) => {
            map[c.id] = c.name;
        });
        return map;
    }, [centers]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return patients.filter((p) => {
            if (filterPhc && String(p.phc) !== filterPhc) return false;
            if (filterGender && p.gender !== filterGender) return false;
            if (!q) return true;
            const phcName = (phcMap[p.phc] || "").toLowerCase();
            return (
                p.name?.toLowerCase().includes(q) ||
                p.contact?.toLowerCase().includes(q) ||
                p.address?.toLowerCase().includes(q) ||
                phcName.includes(q)
            );
        });
    }, [patients, search, filterPhc, filterGender, phcMap]);

    const openCreateModal = () => {
        setEditingItem(null);
        setForm({
            ...INITIAL_FORM,
            phc: centers[0]?.id ? String(centers[0].id) : "",
        });
        setFormErrors({});
        setModalOpen(true);
    };

    const openEditModal = (item) => {
        setEditingItem(item);
        setForm({
            phc: String(item.phc ?? ""),
            name: item.name || "",
            age: String(item.age ?? ""),
            gender: item.gender || "MALE",
            contact: item.contact || "",
            address: item.address || "",
        });
        setFormErrors({});
        setModalOpen(true);
    };

    const validate = () => {
        const errs = {};
        if (!form.phc) errs.phc = "Please select a PHC Center.";
        if (!form.name.trim()) errs.name = "Patient name is required.";
        const ageNum = Number(form.age);
        if (form.age === "" || Number.isNaN(ageNum) || ageNum < 0 || ageNum > 130) {
            errs.age = "Enter a valid age between 0 and 130.";
        }
        if (!form.address.trim()) errs.address = "Address is required.";
        setFormErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        setSubmitting(true);
        const payload = {
            phc: Number(form.phc),
            name: form.name.trim(),
            age: Number(form.age),
            gender: form.gender,
            contact: form.contact.trim() || null,
            address: form.address.trim(),
        };

        try {
            if (editingItem) {
                await patientService.update(editingItem.id, payload);
                toast.success("Patient record updated.");
            } else {
                await patientService.create(payload);
                toast.success("New patient registered.");
            }
            setModalOpen(false);
            await fetchData();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Unable to save patient."));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await patientService.remove(deleteTarget.id);
            toast.success(`Patient "${deleteTarget.name}" deleted.`);
            setDeleteTarget(null);
            await fetchData();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to delete patient."));
        } finally {
            setDeleting(false);
        }
    };

    const columns = [
        {
            key: "name",
            header: "Patient Name",
            render: (row) => (
                <div className="cell-primary">
                    <span className="cell-title">{row.name}</span>
                    <span className="cell-sub">ID #{row.id}</span>
                </div>
            ),
        },
        {
            key: "phc",
            header: "PHC Center",
            render: (row) => phcMap[row.phc] || `PHC #${row.phc}`,
        },
        {
            key: "age",
            header: "Age / Gender",
            render: (row) => (
                <div className="cell-inline">
                    <span>{row.age} yrs</span>
                    <span className={`badge badge-gender-${row.gender?.toLowerCase()}`}>
                        {row.gender}
                    </span>
                </div>
            ),
        },
        {
            key: "contact",
            header: "Contact",
            render: (row) => row.contact || <span className="text-muted">Not provided</span>,
        },
        {
            key: "address",
            header: "Address",
            render: (row) => <span className="truncate-cell">{row.address}</span>,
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
                        title="Edit patient"
                        onClick={() => openEditModal(row)}
                    >
                        <Edit2 size={15} />
                    </button>
                    <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        title="Delete patient"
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
                title="Patient Management"
                subtitle="Register, search, and maintain patient demographics across PHC centers"
                badge={`${patients.length} Total`}
                actions={
                    <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                        <Plus size={17} />
                        Add Patient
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
                            placeholder="Search by name, contact, address, or PHC..."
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
                        <select
                            className="filter-select"
                            value={filterGender}
                            onChange={(e) => {
                                setFilterGender(e.target.value);
                                setPage(1);
                            }}
                            aria-label="Filter by Gender"
                        >
                            <option value="">All Genders</option>
                            <option value="MALE">Male</option>
                            <option value="FEMALE">Female</option>
                            <option value="OTHER">Other</option>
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
                    emptyTitle="No patients registered"
                    emptyDescription="Add your first patient record or adjust your search filters."
                    emptyAction={
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={openCreateModal}
                        >
                            <Users size={15} />
                            Register Patient
                        </button>
                    }
                />
            </div>

            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingItem ? "Edit Patient Details" : "Register New Patient"}
                subtitle="Fields marked with * are required by the Smart PHC registry."
            >
                <form onSubmit={handleSubmit} className="modal-form" noValidate>
                    <div className="form-grid-2">
                        <div className="form-group">
                            <label htmlFor="patient-name">Full Name *</label>
                            <input
                                id="patient-name"
                                type="text"
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                placeholder="e.g., Aarav Sharma"
                            />
                            {formErrors.name && <span className="field-error">{formErrors.name}</span>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="patient-phc">PHC Center *</label>
                            <select
                                id="patient-phc"
                                value={form.phc}
                                onChange={(e) => setForm({ ...form, phc: e.target.value })}
                            >
                                <option value="">Select PHC Center</option>
                                {centers.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name} ({c.district})
                                    </option>
                                ))}
                            </select>
                            {formErrors.phc && <span className="field-error">{formErrors.phc}</span>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="patient-age">Age *</label>
                            <input
                                id="patient-age"
                                type="number"
                                min="0"
                                max="130"
                                value={form.age}
                                onChange={(e) => setForm({ ...form, age: e.target.value })}
                                placeholder="Years"
                            />
                            {formErrors.age && <span className="field-error">{formErrors.age}</span>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="patient-gender">Gender *</label>
                            <select
                                id="patient-gender"
                                value={form.gender}
                                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                            >
                                <option value="MALE">Male</option>
                                <option value="FEMALE">Female</option>
                                <option value="OTHER">Other</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="patient-contact">Contact Number</label>
                        <input
                            id="patient-contact"
                            type="text"
                            value={form.contact}
                            onChange={(e) => setForm({ ...form, contact: e.target.value })}
                            placeholder="Optional phone number"
                            maxLength={15}
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="patient-address">Address *</label>
                        <textarea
                            id="patient-address"
                            rows={3}
                            value={form.address}
                            onChange={(e) => setForm({ ...form, address: e.target.value })}
                            placeholder="Village, street, or locality"
                        />
                        {formErrors.address && (
                            <span className="field-error">{formErrors.address}</span>
                        )}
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
                            {editingItem ? "Save Changes" : "Register Patient"}
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                loading={deleting}
                title="Delete Patient Record"
                message={`Are you sure you want to delete "${deleteTarget?.name}"? Associated medical records may also be removed.`}
            />
        </div>
    );
}

export default Patients;
