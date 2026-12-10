import { useCallback, useEffect, useMemo, useState } from "react";
import { Edit2, Eye, FileText, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { Modal } from "../components/Modal";
import { PageHeader } from "../components/PageHeader";
import { useToast } from "../context/contexts";
import {
    doctorService,
    extractErrorMessage,
    patientService,
    recordService,
} from "../services/apiService";

const INITIAL_FORM = {
    patient: "",
    doctor: "",
    diagnosis: "",
    prescription: "",
};

function MedicalRecords() {
    const toast = useToast();

    const [records, setRecords] = useState([]);
    const [patients, setPatients] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    const [modalOpen, setModalOpen] = useState(false);
    const [viewRecord, setViewRecord] = useState(null);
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
            const [recRes, patRes, docRes] = await Promise.all([
                recordService.list(),
                patientService.list(),
                doctorService.list(),
            ]);
            const sorted = Array.isArray(recRes)
                ? [...recRes].sort((a, b) => (b.date || "").localeCompare(a.date || ""))
                : [];
            setRecords(sorted);
            setPatients(Array.isArray(patRes) ? patRes : []);
            setDoctors(Array.isArray(docRes) ? docRes : []);
        } catch (err) {
            setError(extractErrorMessage(err, "Failed to load medical records."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        Promise.all([recordService.list(), patientService.list(), doctorService.list()])
            .then(([recRes, patRes, docRes]) => {
                if (cancelled) return;
                const sorted = Array.isArray(recRes)
                    ? [...recRes].sort((a, b) => (b.date || "").localeCompare(a.date || ""))
                    : [];
                setRecords(sorted);
                setPatients(Array.isArray(patRes) ? patRes : []);
                setDoctors(Array.isArray(docRes) ? docRes : []);
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(extractErrorMessage(err, "Failed to load medical records."));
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
        if (!q) return records;
        return records.filter(
            (r) =>
                r.patient_name?.toLowerCase().includes(q) ||
                r.doctor_name?.toLowerCase().includes(q) ||
                r.diagnosis?.toLowerCase().includes(q) ||
                r.prescription?.toLowerCase().includes(q)
        );
    }, [records, search]);

    const openCreateModal = () => {
        setEditingItem(null);
        setForm({
            patient: patients[0]?.id ? String(patients[0].id) : "",
            doctor: doctors[0]?.id ? String(doctors[0].id) : "",
            diagnosis: "",
            prescription: "",
        });
        setFormErrors({});
        setModalOpen(true);
    };

    const openEditModal = (item) => {
        setEditingItem(item);
        setForm({
            patient: String(item.patient ?? ""),
            doctor: item.doctor ? String(item.doctor) : "",
            diagnosis: item.diagnosis || "",
            prescription: item.prescription || "",
        });
        setFormErrors({});
        setModalOpen(true);
    };

    const validate = () => {
        const errs = {};
        if (!form.patient) errs.patient = "Please select a patient.";
        if (!form.diagnosis.trim()) errs.diagnosis = "Diagnosis is required.";
        if (!form.prescription.trim()) errs.prescription = "Prescription is required.";
        setFormErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        setSubmitting(true);
        const payload = {
            patient: Number(form.patient),
            doctor: form.doctor ? Number(form.doctor) : null,
            diagnosis: form.diagnosis.trim(),
            prescription: form.prescription.trim(),
        };

        try {
            if (editingItem) {
                await recordService.update(editingItem.id, payload);
                toast.success("Medical record updated.");
            } else {
                await recordService.create(payload);
                toast.success("Medical record created.");
            }
            setModalOpen(false);
            await fetchData();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Unable to save medical record."));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await recordService.remove(deleteTarget.id);
            toast.success("Medical record deleted.");
            setDeleteTarget(null);
            await fetchData();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to delete medical record."));
        } finally {
            setDeleting(false);
        }
    };

    const columns = [
        {
            key: "patient_name",
            header: "Patient",
            render: (row) => (
                <div className="cell-primary">
                    <span className="cell-title">
                        {row.patient_name || `Patient #${row.patient}`}
                    </span>
                    <span className="cell-sub">Record #{row.id}</span>
                </div>
            ),
        },
        {
            key: "doctor_name",
            header: "Attending Doctor",
            render: (row) =>
                row.doctor_name ? (
                    `Dr. ${row.doctor_name}`
                ) : row.doctor ? (
                    `Doctor #${row.doctor}`
                ) : (
                    <span className="text-muted">Unassigned</span>
                ),
        },
        {
            key: "diagnosis",
            header: "Diagnosis",
            render: (row) => <span className="truncate-cell">{row.diagnosis}</span>,
        },
        {
            key: "prescription",
            header: "Prescription",
            render: (row) => <span className="truncate-cell">{row.prescription}</span>,
        },
        {
            key: "date",
            header: "Consultation Date",
            render: (row) =>
                row.date ? new Date(row.date).toLocaleDateString() : "—",
        },
        {
            key: "actions",
            header: "Actions",
            width: "145px",
            render: (row) => (
                <div className="row-actions">
                    <button
                        type="button"
                        className="icon-btn"
                        title="View full record"
                        onClick={() => setViewRecord(row)}
                    >
                        <Eye size={15} />
                    </button>
                    <button
                        type="button"
                        className="icon-btn"
                        title="Edit record"
                        onClick={() => openEditModal(row)}
                    >
                        <Edit2 size={15} />
                    </button>
                    <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        title="Delete record"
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
                title="Medical Records"
                subtitle="Clinical consultation notes, diagnoses, and patient prescriptions"
                badge={`${records.length} Records`}
                actions={
                    <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                        <Plus size={17} />
                        Add Medical Record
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
                            placeholder="Search by patient, doctor, diagnosis, or prescription..."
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
                    emptyTitle="No medical records recorded"
                    emptyDescription="Create a consultation record for any registered patient."
                    emptyAction={
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={openCreateModal}
                        >
                            <FileText size={15} />
                            New Consultation Record
                        </button>
                    }
                />
            </div>

            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingItem ? "Edit Medical Record" : "New Medical Consultation Record"}
                subtitle="Log diagnosis and prescribed treatment."
            >
                <form onSubmit={handleSubmit} className="modal-form" noValidate>
                    <div className="form-grid-2">
                        <div className="form-group">
                            <label htmlFor="rec-patient">Patient *</label>
                            <select
                                id="rec-patient"
                                value={form.patient}
                                onChange={(e) => setForm({ ...form, patient: e.target.value })}
                            >
                                <option value="">Select Patient</option>
                                {patients.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name} ({p.age}y, {p.gender})
                                    </option>
                                ))}
                            </select>
                            {formErrors.patient && (
                                <span className="field-error">{formErrors.patient}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="rec-doctor">Doctor</label>
                            <select
                                id="rec-doctor"
                                value={form.doctor}
                                onChange={(e) => setForm({ ...form, doctor: e.target.value })}
                            >
                                <option value="">Auto / Unassigned</option>
                                {doctors.map((d) => (
                                    <option key={d.id} value={d.id}>
                                        Dr. {d.full_name || d.username}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="rec-diagnosis">Diagnosis *</label>
                        <textarea
                            id="rec-diagnosis"
                            rows={3}
                            value={form.diagnosis}
                            onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
                            placeholder="Clinical findings and diagnosis"
                        />
                        {formErrors.diagnosis && (
                            <span className="field-error">{formErrors.diagnosis}</span>
                        )}
                    </div>

                    <div className="form-group">
                        <label htmlFor="rec-prescription">Prescription *</label>
                        <textarea
                            id="rec-prescription"
                            rows={3}
                            value={form.prescription}
                            onChange={(e) => setForm({ ...form, prescription: e.target.value })}
                            placeholder="Medications, dosage, and instructions"
                        />
                        {formErrors.prescription && (
                            <span className="field-error">{formErrors.prescription}</span>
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
                            {editingItem ? "Save Record" : "Create Record"}
                        </button>
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={Boolean(viewRecord)}
                onClose={() => setViewRecord(null)}
                title={`Medical Record #${viewRecord?.id || ""}`}
                subtitle={
                    viewRecord?.date
                        ? `Recorded on ${new Date(viewRecord.date).toLocaleString()}`
                        : ""
                }
            >
                {viewRecord && (
                    <div className="record-detail">
                        <div className="detail-pair">
                            <span className="detail-label">Patient</span>
                            <span className="detail-val">
                                {viewRecord.patient_name || `Patient #${viewRecord.patient}`}
                            </span>
                        </div>
                        <div className="detail-pair">
                            <span className="detail-label">Doctor</span>
                            <span className="detail-val">
                                {viewRecord.doctor_name
                                    ? `Dr. ${viewRecord.doctor_name}`
                                    : "Not specified"}
                            </span>
                        </div>
                        <div className="detail-block">
                            <span className="detail-label">Diagnosis</span>
                            <p>{viewRecord.diagnosis}</p>
                        </div>
                        <div className="detail-block">
                            <span className="detail-label">Prescription</span>
                            <p>{viewRecord.prescription}</p>
                        </div>
                    </div>
                )}
            </Modal>

            <ConfirmDialog
                isOpen={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                loading={deleting}
                title="Delete Medical Record"
                message={`Delete consultation record #${deleteTarget?.id} for ${
                    deleteTarget?.patient_name || "this patient"
                }?`}
            />
        </div>
    );
}

export default MedicalRecords;

