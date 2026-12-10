import { useMemo } from "react";
import {
    ArcElement,
    BarElement,
    CategoryScale,
    Chart as ChartJS,
    Legend,
    LinearScale,
    LineElement,
    PointElement,
    Title,
    Tooltip,
    Filler,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import { Activity, BarChart2, CalendarCheck, Package, Users } from "lucide-react";

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

const BASE_FONT = {
    family: "'Inter', system-ui, -apple-system, sans-serif",
    size: 12,
};

function ChartEmptyState({ icon: Icon, title, description }) {
    return (
        <div className="chart-empty">
            <div className="chart-empty-icon">
                <Icon size={22} />
            </div>
            <p className="chart-empty-title">{title}</p>
            <p className="chart-empty-desc">{description}</p>
        </div>
    );
}

export function ChartsSection({
    patients = [],
    attendance = [],
    stock = [],
    records = [],
    loading = false,
}) {
    // 1. Patient statistics by gender
    const patientChartData = useMemo(() => {
        if (!patients.length) return null;
        const counts = { MALE: 0, FEMALE: 0, OTHER: 0 };
        patients.forEach((p) => {
            if (counts[p.gender] !== undefined) counts[p.gender] += 1;
            else counts.OTHER += 1;
        });

        return {
            labels: ["Male", "Female", "Other"],
            datasets: [
                {
                    label: "Patients",
                    data: [counts.MALE, counts.FEMALE, counts.OTHER],
                    backgroundColor: ["#0284c7", "#0d9488", "#64748b"],
                    borderColor: "#ffffff",
                    borderWidth: 3,
                    hoverOffset: 6,
                },
            ],
        };
    }, [patients]);

    // 2. Doctor attendance grouped by date
    const attendanceChartData = useMemo(() => {
        if (!attendance.length) return null;
        const byDate = {};
        attendance.forEach((entry) => {
            const d = entry.date;
            if (!byDate[d]) byDate[d] = { PRESENT: 0, ABSENT: 0 };
            if (entry.status === "PRESENT") byDate[d].PRESENT += 1;
            else byDate[d].ABSENT += 1;
        });

        const sortedDates = Object.keys(byDate).sort().slice(-10);
        return {
            labels: sortedDates,
            datasets: [
                {
                    label: "Present",
                    data: sortedDates.map((d) => byDate[d].PRESENT),
                    backgroundColor: "#0d9488",
                    borderRadius: 6,
                    barPercentage: 0.65,
                },
                {
                    label: "Absent",
                    data: sortedDates.map((d) => byDate[d].ABSENT),
                    backgroundColor: "#f43f5e",
                    borderRadius: 6,
                    barPercentage: 0.65,
                },
            ],
        };
    }, [attendance]);

    // 3. Pharmacy stock overview: current quantity vs minimum level
    const stockChartData = useMemo(() => {
        if (!stock.length) return null;
        const sorted = [...stock]
            .sort((a, b) => a.quantity - a.min_level - (b.quantity - b.min_level))
            .slice(0, 8);

        return {
            labels: sorted.map((item) => {
                const name = item.medicine_name || `Med #${item.medicine}`;
                return name.length > 16 ? `${name.slice(0, 15)}…` : name;
            }),
            datasets: [
                {
                    label: "Current Qty",
                    data: sorted.map((item) => item.quantity),
                    backgroundColor: sorted.map((item) =>
                        item.quantity < item.min_level ? "#f59e0b" : "#0284c7"
                    ),
                    borderRadius: 6,
                    barPercentage: 0.7,
                },
                {
                    label: "Min Level",
                    data: sorted.map((item) => item.min_level),
                    backgroundColor: "#cbd5e1",
                    borderRadius: 6,
                    barPercentage: 0.7,
                },
            ],
        };
    }, [stock]);

    // 4. Healthcare activity overview: consultations & patient registrations by date
    const activityChartData = useMemo(() => {
        if (!records.length && !patients.length) return null;

        const byDate = {};
        patients.forEach((p) => {
            const d = p.created_at ? p.created_at.slice(0, 10) : null;
            if (!d) return;
            if (!byDate[d]) byDate[d] = { patients: 0, records: 0 };
            byDate[d].patients += 1;
        });
        records.forEach((r) => {
            const d = r.date ? r.date.slice(0, 10) : null;
            if (!d) return;
            if (!byDate[d]) byDate[d] = { patients: 0, records: 0 };
            byDate[d].records += 1;
        });

        const dates = Object.keys(byDate).sort().slice(-10);
        if (!dates.length) return null;

        return {
            labels: dates,
            datasets: [
                {
                    label: "Consultations (Records)",
                    data: dates.map((d) => byDate[d].records),
                    borderColor: "#0284c7",
                    backgroundColor: "rgba(2, 132, 199, 0.12)",
                    fill: true,
                    tension: 0.35,
                    pointRadius: 4,
                    pointBackgroundColor: "#0284c7",
                },
                {
                    label: "Patient Registrations",
                    data: dates.map((d) => byDate[d].patients),
                    borderColor: "#0d9488",
                    backgroundColor: "rgba(13, 148, 136, 0.12)",
                    fill: true,
                    tension: 0.35,
                    pointRadius: 4,
                    pointBackgroundColor: "#0d9488",
                },
            ],
        };
    }, [records, patients]);

    const commonCartesianOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: "bottom",
                labels: {
                    boxWidth: 10,
                    usePointStyle: true,
                    pointStyle: "circle",
                    font: BASE_FONT,
                    color: "#475569",
                },
            },
            tooltip: {
                backgroundColor: "#0f172a",
                padding: 10,
                cornerRadius: 8,
                titleFont: { ...BASE_FONT, weight: "600" },
                bodyFont: BASE_FONT,
            },
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: { font: BASE_FONT, color: "#64748b" },
            },
            y: {
                beginAtZero: true,
                ticks: { precision: 0, font: BASE_FONT, color: "#64748b" },
                grid: { color: "#f1f5f9" },
            },
        },
    };

    const doughnutOptions = {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "66%",
        plugins: {
            legend: {
                position: "bottom",
                labels: {
                    boxWidth: 10,
                    usePointStyle: true,
                    pointStyle: "circle",
                    font: BASE_FONT,
                    color: "#475569",
                },
            },
            tooltip: {
                backgroundColor: "#0f172a",
                padding: 10,
                cornerRadius: 8,
            },
        },
    };

    return (
        <div className="charts-grid">
            <div className="card chart-card">
                <div className="card-header">
                    <div>
                        <h3 className="card-title">Patient Statistics</h3>
                        <p className="card-subtitle">Gender distribution across registered patients</p>
                    </div>
                    <span className="chip chip-blue">
                        <Users size={14} /> {patients.length} total
                    </span>
                </div>
                <div className="chart-body">
                    {loading ? (
                        <div className="chart-skeleton" />
                    ) : patientChartData ? (
                        <Doughnut data={patientChartData} options={doughnutOptions} />
                    ) : (
                        <ChartEmptyState
                            icon={Users}
                            title="No patient data yet"
                            description="Register patients to visualize real demographic breakdowns."
                        />
                    )}
                </div>
            </div>

            <div className="card chart-card">
                <div className="card-header">
                    <div>
                        <h3 className="card-title">Doctor Attendance</h3>
                        <p className="card-subtitle">Daily present vs absent counts</p>
                    </div>
                    <span className="chip chip-teal">
                        <CalendarCheck size={14} /> {attendance.length} logs
                    </span>
                </div>
                <div className="chart-body">
                    {loading ? (
                        <div className="chart-skeleton" />
                    ) : attendanceChartData ? (
                        <Bar data={attendanceChartData} options={commonCartesianOptions} />
                    ) : (
                        <ChartEmptyState
                            icon={CalendarCheck}
                            title="No attendance records"
                            description="Mark doctor attendance to track daily presence trends."
                        />
                    )}
                </div>
            </div>

            <div className="card chart-card">
                <div className="card-header">
                    <div>
                        <h3 className="card-title">Pharmacy Stock Overview</h3>
                        <p className="card-subtitle">Available quantity vs minimum threshold</p>
                    </div>
                    <span className="chip chip-amber">
                        <Package size={14} /> {stock.length} items
                    </span>
                </div>
                <div className="chart-body">
                    {loading ? (
                        <div className="chart-skeleton" />
                    ) : stockChartData ? (
                        <Bar data={stockChartData} options={commonCartesianOptions} />
                    ) : (
                        <ChartEmptyState
                            icon={BarChart2}
                            title="No stock entries available"
                            description="Add medicine inventory per PHC to monitor stock levels."
                        />
                    )}
                </div>
            </div>

            <div className="card chart-card">
                <div className="card-header">
                    <div>
                        <h3 className="card-title">Healthcare Activity Overview</h3>
                        <p className="card-subtitle">Consultations &amp; new registrations by date</p>
                    </div>
                    <span className="chip chip-navy">
                        <Activity size={14} /> {records.length} records
                    </span>
                </div>
                <div className="chart-body">
                    {loading ? (
                        <div className="chart-skeleton" />
                    ) : activityChartData ? (
                        <Line data={activityChartData} options={commonCartesianOptions} />
                    ) : (
                        <ChartEmptyState
                            icon={Activity}
                            title="No healthcare activity yet"
                            description="Consultations and patient registrations will appear here."
                        />
                    )}
                </div>
            </div>
        </div>
    );
}

