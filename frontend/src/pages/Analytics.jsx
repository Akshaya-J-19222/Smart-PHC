import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Building2, RefreshCw, Search } from "lucide-react";
import { ChartsSection } from "../components/ChartsSection";
import { DataTable } from "../components/DataTable";
import { PageHeader } from "../components/PageHeader";
import {
    analyticsService,
    attendanceService,
    extractErrorMessage,
    patientService,
    phcService,
    recordService,
    stockService,
} from "../services/apiService";

function Analytics() {
    const [summary, setSummary] = useState({ stats: {}, alerts: [] });
    const [centers, setCenters] = useState([]);
    const [patients, setPatients] = useState([]);
    const [attendance, setAttendance] = useState([]);
    const [stock, setStock] = useState([]);
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    const fetchAnalytics = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const [sumRes, phcRes, patRes, attRes, stkRes, recRes] = await Promise.all([
                analyticsService.getSummary(),
                phcService.list(),
                patientService.list(),
                attendanceService.list(),
                stockService.list(),
                recordService.list(),
            ]);
            setSummary(sumRes || { stats: {}, alerts: [] });
            setCenters(Array.isArray(phcRes) ? phcRes : []);
            setPatients(Array.isArray(patRes) ? patRes : []);
            setAttendance(Array.isArray(attRes) ? attRes : []);
            setStock(Array.isArray(stkRes) ? stkRes : []);
            setRecords(Array.isArray(recRes) ? recRes : []);
        } catch (err) {
            setError(extractErrorMessage(err, "Unable to load analytics data."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        Promise.all([
            analyticsService.getSummary(),
            phcService.list(),
            patientService.list(),
            attendanceService.list(),
            stockService.list(),
            recordService.list(),
        ])
            .then(([sumRes, phcRes, patRes, attRes, stkRes, recRes]) => {
                if (cancelled) return;
                setSummary(sumRes || { stats: {}, alerts: [] });
                setCenters(Array.isArray(phcRes) ? phcRes : []);
                setPatients(Array.isArray(patRes) ? patRes : []);
                setAttendance(Array.isArray(attRes) ? attRes : []);
                setStock(Array.isArray(stkRes) ? stkRes : []);
                setRecords(Array.isArray(recRes) ? recRes : []);
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(extractErrorMessage(err, "Unable to load analytics data."));
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const phcBreakdown = useMemo(() => {
        const q = search.trim().toLowerCase();
        return centers
            .map((center) => {
                const patientCount = patients.filter((p) => p.phc === center.id).length;
                const centerStock = stock.filter((s) => s.phc === center.id);
                const lowCount = centerStock.filter(
                    (s) => s.low_stock ?? s.quantity < s.min_level
                ).length;
                return {
                    id: center.id,
                    name: center.name,
                    district: center.district,
                    location: center.location,
                    patientCount,
                    stockItems: centerStock.length,
                    lowCount,
                };
            })
            .filter(
                (row) =>
                    !q ||
                    row.name.toLowerCase().includes(q) ||
                    row.district.toLowerCase().includes(q) ||
                    row.location.toLowerCase().includes(q)
            );
    }, [centers, patients, stock, search]);

    const stats = summary.stats || {};
    const alerts = summary.alerts || [];

    const columns = [
        {
            key: "name",
            header: "PHC Center",
            render: (row) => (
                <div className="cell-primary">
                    <span className="cell-title">{row.name}</span>
                    <span className="cell-sub">{row.location}</span>
                </div>
            ),
        },
        {
            key: "district",
            header: "District",
            render: (row) => <span className="badge badge-teal">{row.district}</span>,
        },
        {
            key: "patientCount",
            header: "Enrolled Patients",
        },
        {
            key: "stockItems",
            header: "Tracked Medicines",
        },
        {
            key: "lowCount",
            header: "Low Stock Alerts",
            render: (row) =>
                row.lowCount > 0 ? (
                    <span className="badge badge-amber">{row.lowCount} Low</span>
                ) : (
                    <span className="badge badge-emerald">Healthy</span>
                ),
        },
    ];

    return (
        <div className="page-container">
            <PageHeader
                title="Analytics & Reports"
                subtitle="Live operational metrics computed directly from backend records"
                actions={
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={fetchAnalytics}
                        disabled={loading}
                    >
                        <RefreshCw size={16} className={loading ? "spin" : ""} />
                        Refresh Report
                    </button>
                }
            />

            {error && <div className="banner-error">{error}</div>}

            <div className="kpi-strip">
                <div className="kpi-mini">
                    <span>Total PHCs</span>
                    <strong>{loading ? "—" : stats.total_phcs ?? 0}</strong>
                </div>
                <div className="kpi-mini">
                    <span>Doctors</span>
                    <strong>{loading ? "—" : stats.total_doctors ?? 0}</strong>
                </div>
                <div className="kpi-mini">
                    <span>Patients</span>
                    <strong>{loading ? "—" : stats.total_patients ?? 0}</strong>
                </div>
                <div className="kpi-mini">
                    <span>Present Today</span>
                    <strong>{loading ? "—" : stats.present_today ?? 0}</strong>
                </div>
                <div className="kpi-mini">
                    <span>Consultations</span>
                    <strong>{loading ? "—" : records.length}</strong>
                </div>
                <div className="kpi-mini">
                    <span>Active Alerts</span>
                    <strong>{loading ? "—" : alerts.length}</strong>
                </div>
            </div>

            <ChartsSection
                patients={patients}
                attendance={attendance}
                stock={stock}
                records={records}
                loading={loading}
            />

            <div className="card">
                <div className="card-header">
                    <div>
                        <h3 className="card-title">PHC Center Performance Breakdown</h3>
                        <p className="card-subtitle">
                            Patient enrollment and medicine stock status per center
                        </p>
                    </div>
                </div>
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
                            placeholder="Filter centers by name, district, or location..."
                        />
                    </div>
                </div>
                <DataTable
                    columns={columns}
                    data={phcBreakdown}
                    loading={loading}
                    page={page}
                    pageSize={6}
                    onPageChange={setPage}
                    emptyTitle="No PHC centers available"
                    emptyDescription="Add PHC centers to view per-facility operational metrics."
                    emptyAction={
                        <span className="text-muted cell-inline">
                            <Building2 size={15} /> Waiting for center data
                        </span>
                    }
                />
            </div>

            {alerts.length > 0 && (
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Active System Alerts ({alerts.length})</h3>
                    </div>
                    <div className="alerts-list">
                        {alerts.map((alert, i) => (
                            <div
                                key={i}
                                className={`alert-row ${
                                    alert.severity === "CRITICAL"
                                        ? "severity-critical"
                                        : "severity-warning"
                                }`}
                            >
                                <div className="alert-row-icon">
                                    <AlertTriangle size={18} />
                                </div>
                                <div className="alert-row-body">
                                    <div className="alert-row-meta">
                                        <span className="alert-badge">{alert.type}</span>
                                        <span className="alert-severity">{alert.severity}</span>
                                    </div>
                                    <p className="alert-row-message">{alert.message}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export default Analytics;
