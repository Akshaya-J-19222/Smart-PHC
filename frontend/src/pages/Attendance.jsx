import { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { CalendarCheck, Edit2, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { Modal } from "../components/Modal";
import { PageHeader } from "../components/PageHeader";
import { useToast } from "../context/contexts";
import {
    attendanceService,
    doctorService,
    extractErrorMessage,
} from "../services/apiService";

function getTodayISO() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
}

function Attendance() {
    const toast = useToast();
    const outletContext = useOutletContext();
    const refreshAlerts = outletContext?.refreshAlerts;

    const [records, setRecords] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("");
    const [filterDate, setFilterDate] = useState("");
    const [page, setPage] = useState(1);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [form, setForm] = useState({
        doctor: "",
        date: getTodayISO(),
        status: "PRESENT",
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const [attRes, docRes] = await Promise.all([
                attendanceService.list(),
                doctorService.list(),
            ]);
            const sortedAtt = Array.isArray(attRes)
                ? [...attRes].sort((a, b) => (b.date || "").localeCompare(a.date || ""))
                : [];
            setRecords(sortedAtt);
            setDoctors(Array.isArray(docRes) ? docRes : []);
        } catch (err) {
            setError(extractErrorMessage(err, "Failed to load attendance logs."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        Promise.all([attendanceService.list(), doctorService.list()])
            .then(([attRes, docRes]) => {
                if (cancelled) return;
                const sortedAtt = Array.isArray(attRes)
                    ? [...attRes].sort((a, b) => (b.date || "").localeCompare(a.date || ""))
                    : [];
                setRecords(sortedAtt);
                setDoctors(Array.isArray(docRes) ? docRes : []);
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(extractErrorMessage(err, "Failed to load attendance logs."));
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const doctorMap = useMemo(() => {
        const map = {};
        doctors.forEach((d) => {
            map[d.id] = d.full_name || d.username || `Doctor #${d.id}`;
        });
        return map;
    }, [doctors]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return records.filter((r) => {
            if (filterStatus && r.status !== filterStatus) return false;
            if (filterDate && r.date !== filterDate) return false;
            if (!q) return true;
            const docLabel = (r.doctor_name || doctorMap[r.doctor] || "").toLowerCase();
            return docLabel.includes(q) || (r.date || "").includes(q);
        });
    }, [records, search, filterStatus, filterDate, doctorMap]);

    const openCreateModal = () => {
        setEditingItem(null);
        setForm({
            doctor: doctors[0]?.id ? String(doctors[0].id) : "",
            date: getTodayISO(),
            status: "PRESENT",
        });
        setFormErrors({});
        setModalOpen(true);
    };

    const openEditModal = (item) => {
        setEditingItem(item);
        setForm({
            doctor: String(item.doctor ?? ""),
            date: item.date || getTodayISO(),
            status: item.status || "PRESENT",
        });
        setFormErrors({});
        setModalOpen(true);
    };

    const validate = () => {
        const errs = {};
        if (!form.doctor) errs.doctor = "Please select a doctor.";
        if (!form.date) errs.date = "Date is required.";
        setFormErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        setSubmitting(true);
        const payload = {
            doctor: Number(form.doctor),
            date: form.date,
            status: form.status,
        };

        try {
            if (editingItem) {
                await attendanceService.update(editingItem.id, payload);
                toast.success("Attendance record updated.");
            } else {
                await attendanceService.create(payload);
                toast.success("Attendance marked successfully.");
            }
            setModalOpen(false);
            await fetchData();
            refreshAlerts?.();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Unable to save attendance."));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await attendanceService.remove(deleteTarget.id);
            toast.success("Attendance log deleted.");
            setDeleteTarget(null);
            await fetchData();
            refreshAlerts?.();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to delete attendance log."));
        } finally {
            setDeleting(false);
        }
    };

    const columns = [
        {
            key: "doctor",
            header: "Doctor",
            render: (row) => (
                <div className="cell-primary">
                    <span className="cell-title">
                        Dr. {row.doctor_name || doctorMap[row.doctor] || `Doctor #${row.doctor}`}
                    </span>
                    <span className="cell-sub">Doctor ID #{row.doctor}</span>
                </div>
            ),
        },
        {
            key: "date",
            header: "Date",
        },
        {
            key: "status",
            header: "Status",
            render: (row) => (
                <span
                    className={`badge ${
                        row.status === "PRESENT" ? "badge-emerald" : "badge-rose"
                    }`}
                >
                    {row.status}
                </span>
            ),
        },
        {
            key: "marked_at",
            header: "Recorded At",
            render: (row) =>
                row.marked_at ? new Date(row.marked_at).toLocaleString() : "—",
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
                        title="Edit attendance"
                        onClick={() => openEditModal(row)}
                    >
                        <Edit2 size={15} />
                    </button>
                    <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        title="Delete attendance"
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
                title="Doctor Attendance"
                subtitle="Mark daily attendance and monitor physician availability across PHCs"
                badge={`${records.length} Logs`}
                actions={
                    <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                        <Plus size={17} />
                        Mark Attendance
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
                            placeholder="Search by doctor name or date..."
                        />
                    </div>
                    <div className="toolbar-filters">
                        <input
                            type="date"
                            className="filter-select"
                            value={filterDate}
                            onChange={(e) => {
                                setFilterDate(e.target.value);
                                setPage(1);
                            }}
                            aria-label="Filter by Date"
                        />
                        <select
                            className="filter-select"
                            value={filterStatus}
                            onChange={(e) => {
                                setFilterStatus(e.target.value);
                                setPage(1);
                            }}
                            aria-label="Filter by Status"
                        >
                            <option value="">All Statuses</option>
                            <option value="PRESENT">Present</option>
                            <option value="ABSENT">Absent</option>
                        </select>
                        {(filterDate || filterStatus) && (
                            <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => {
                                    setFilterDate("");
                                    setFilterStatus("");
                                }}
                            >
                                Clear
                            </button>
                        )}
                    </div>
                </div>

                <DataTable
                    columns={columns}
                    data={filtered}
                    loading={loading}
                    page={page}
                    pageSize={8}
                    onPageChange={setPage}
                    emptyTitle="No attendance logs found"
                    emptyDescription="Mark daily attendance for registered doctors to track presence."
                    emptyAction={
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={openCreateModal}
                        >
                            <CalendarCheck size={15} />
                            Mark Attendance
                        </button>
                    }
                />
            </div>

            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingItem ? "Edit Attendance Record" : "Mark Doctor Attendance"}
                subtitle="Each doctor can have one attendance entry per date."
            >
                <form onSubmit={handleSubmit} className="modal-form" noValidate>
                    <div className="form-group">
                        <label htmlFor="att-doctor">Doctor *</label>
                        <select
                            id="att-doctor"
                            value={form.doctor}
                            onChange={(e) => setForm({ ...form, doctor: e.target.value })}
                        >
                            <option value="">Select Doctor</option>
                            {doctors.map((d) => (
                                <option key={d.id} value={d.id}>
                                    Dr. {d.full_name || d.username} ({d.specialization})
                                </option>
                            ))}
                        </select>
                        {formErrors.doctor && (
                            <span className="field-error">{formErrors.doctor}</span>
                        )}
                    </div>

                    <div className="form-grid-2">
                        <div className="form-group">
                            <label htmlFor="att-date">Date *</label>
                            <input
                                id="att-date"
                                type="date"
                                value={form.date}
                                onChange={(e) => setForm({ ...form, date: e.target.value })}
                            />
                            {formErrors.date && (
                                <span className="field-error">{formErrors.date}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="att-status">Status *</label>
                            <select
                                id="att-status"
                                value={form.status}
                                onChange={(e) => setForm({ ...form, status: e.target.value })}
                            >
                                <option value="PRESENT">Present</option>
                                <option value="ABSENT">Absent</option>
                            </select>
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
                            {editingItem ? "Update Attendance" : "Save Attendance"}
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                loading={deleting}
                title="Delete Attendance Record"
                message={`Remove attendance record for ${deleteTarget?.date}?`}
            />
        </div>
    );
}

export default Attendance;

