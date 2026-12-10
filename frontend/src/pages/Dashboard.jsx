import { useCallback, useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
    AlertTriangle,
    ArrowRight,
    Building2,
    CalendarCheck,
    CheckCircle2,
    Package,
    RefreshCw,
    ShieldAlert,
    Stethoscope,
    Users,
} from "lucide-react";
import { ChartsSection } from "../components/ChartsSection";
import { PageHeader } from "../components/PageHeader";
import { useAuth } from "../context/contexts";
import {
    analyticsService,
    attendanceService,
    extractErrorMessage,
    patientService,
    recordService,
    stockService,
} from "../services/apiService";

function Dashboard() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const outletContext = useOutletContext();
    const refreshAlerts = outletContext?.refreshAlerts;

    const [stats, setStats] = useState({});
    const [alerts, setAlerts] = useState([]);
    const [chartData, setChartData] = useState({
        patients: [],
        attendance: [],
        stock: [],
        records: [],
    });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const fetchDashboard = useCallback(
        async (isManualRefresh = false) => {
            if (isManualRefresh) setRefreshing(true);
            else setLoading(true);
            setError("");

            try {
                const [summaryRes, patientsRes, attendanceRes, stockRes, recordsRes] =
                    await Promise.all([
                        analyticsService.getSummary(),
                        patientService.list(),
                        attendanceService.list(),
                        stockService.list(),
                        recordService.list(),
                    ]);

                setStats(summaryRes?.stats || {});
                setAlerts(summaryRes?.alerts || []);
                setChartData({
                    patients: Array.isArray(patientsRes) ? patientsRes : [],
                    attendance: Array.isArray(attendanceRes) ? attendanceRes : [],
                    stock: Array.isArray(stockRes) ? stockRes : [],
                    records: Array.isArray(recordsRes) ? recordsRes : [],
                });

                if (refreshAlerts) refreshAlerts();
            } catch (err) {
                setError(extractErrorMessage(err, "Unable to load dashboard data."));
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [refreshAlerts]
    );

    useEffect(() => {
        let cancelled = false;
        Promise.all([
            analyticsService.getSummary(),
            patientService.list(),
            attendanceService.list(),
            stockService.list(),
            recordService.list(),
        ])
            .then(([summaryRes, patientsRes, attendanceRes, stockRes, recordsRes]) => {
                if (cancelled) return;
                setStats(summaryRes?.stats || {});
                setAlerts(summaryRes?.alerts || []);
                setChartData({
                    patients: Array.isArray(patientsRes) ? patientsRes : [],
                    attendance: Array.isArray(attendanceRes) ? attendanceRes : [],
                    stock: Array.isArray(stockRes) ? stockRes : [],
                    records: Array.isArray(recordsRes) ? recordsRes : [],
                });
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(extractErrorMessage(err, "Unable to load dashboard data."));
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const statCards = [
        {
            key: "total_phcs",
            label: "Total PHCs",
            description: "Active primary health centres",
            value: stats.total_phcs ?? 0,
            icon: Building2,
            tone: "navy",
            path: "/centers",
        },
        {
            key: "total_doctors",
            label: "Total Doctors",
            description: "Registered medical officers",
            value: stats.total_doctors ?? 0,
            icon: Stethoscope,
            tone: "blue",
            path: "/doctors",
        },
        {
            key: "total_patients",
            label: "Total Patients",
            description: "Enrolled community patients",
            value: stats.total_patients ?? 0,
            icon: Users,
            tone: "teal",
            path: "/patients",
        },
        {
            key: "present_today",
            label: "Doctors Present Today",
            description: "Checked-in for today's shift",
            value: stats.present_today ?? 0,
            icon: CalendarCheck,
            tone: "emerald",
            path: "/attendance",
        },
        {
            key: "low_stock_count",
            label: "Low Stock Medicines",
            description: "Items below minimum level",
            value: stats.low_stock_count ?? 0,
            icon: Package,
            tone: "amber",
            path: "/inventory",
        },
    ];

    return (
        <div className="page-container">
            <PageHeader
                title="Healthcare Operations Dashboard"
                subtitle={`Real-time overview across all Primary Health Centres • Signed in as ${
                    user?.username || "User"
                } (${user?.role || "STAFF"})`}
                actions={
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => fetchDashboard(true)}
                        disabled={refreshing || loading}
                    >
                        <RefreshCw size={16} className={refreshing ? "spin" : ""} />
                        {refreshing ? "Refreshing..." : "Refresh Data"}
                    </button>
                }
            />

            {error && (
                <div className="banner-error" role="alert">
                    <AlertTriangle size={18} />
                    <span>{error}</span>
                </div>
            )}

            <section className="stats-grid" aria-label="Key healthcare statistics">
                {statCards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <button
                            key={card.key}
                            type="button"
                            className={`stat-card tone-${card.tone}`}
                            onClick={() => navigate(card.path)}
                        >
                            <div className="stat-card-top">
                                <div className="stat-icon-box">
                                    <Icon size={21} />
                                </div>
                                <ArrowRight size={16} className="stat-arrow" />
                            </div>
                            <div className="stat-value">
                                {loading ? "—" : card.value}
                            </div>
                            <div className="stat-label">{card.label}</div>
                            <div className="stat-desc">{card.description}</div>
                        </button>
                    );
                })}
            </section>

            <section className="dashboard-analytics-section">
                <ChartsSection
                    patients={chartData.patients}
                    attendance={chartData.attendance}
                    stock={chartData.stock}
                    records={chartData.records}
                    loading={loading}
                />
            </section>

            <section className="card alerts-panel">
                <div className="card-header">
                    <div>
                        <h3 className="card-title">Alerts &amp; Notifications</h3>
                        <p className="card-subtitle">
                            Live monitoring for low medicine stock and doctor absenteeism
                        </p>
                    </div>
                    <span className={`chip ${alerts.length > 0 ? "chip-rose" : "chip-teal"}`}>
                        {alerts.length} {alerts.length === 1 ? "Alert" : "Alerts"}
                    </span>
                </div>

                {loading ? (
                    <div className="alerts-loading">Checking system alerts...</div>
                ) : alerts.length === 0 ? (
                    <div className="alerts-empty">
                        <div className="alerts-empty-icon">
                            <CheckCircle2 size={24} />
                        </div>
                        <div>
                            <h4>All systems operating normally</h4>
                            <p>
                                No low-stock warnings or extended doctor absence alerts reported
                                by the backend.
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="alerts-list">
                        {alerts.map((alert, index) => {
                            const isCritical = alert.severity === "CRITICAL";
                            const isLowStock = alert.type === "LOW_STOCK";
                            return (
                                <div
                                    className={`alert-row ${
                                        isCritical ? "severity-critical" : "severity-warning"
                                    }`}
                                    key={index}
                                >
                                    <div className="alert-row-icon">
                                        {isCritical ? (
                                            <ShieldAlert size={19} />
                                        ) : (
                                            <AlertTriangle size={19} />
                                        )}
                                    </div>
                                    <div className="alert-row-body">
                                        <div className="alert-row-meta">
                                            <span className="alert-badge">
                                                {alert.type?.replace(/_/g, " ") || "SYSTEM ALERT"}
                                            </span>
                                            <span className="alert-severity">
                                                {alert.severity || "INFO"}
                                            </span>
                                        </div>
                                        <p className="alert-row-message">
                                            {typeof alert === "string"
                                                ? alert
                                                : alert.message || JSON.stringify(alert)}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        onClick={() =>
                                            navigate(isLowStock ? "/inventory" : "/attendance")
                                        }
                                    >
                                        Inspect
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}

export default Dashboard;
