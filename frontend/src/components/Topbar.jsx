import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    AlertTriangle,
    Bell,
    ChevronDown,
    LogOut,
    Menu,
    Search,
    Settings,
    ShieldAlert,
    BarChart3,
    CheckCircle2,
} from "lucide-react";

const QUICK_ROUTES = [
    { label: "Dashboard Overview", path: "/", keywords: "home stats kpi" },
    { label: "Patients Directory", path: "/patients", keywords: "patient registration demographics" },
    { label: "Doctors Roster", path: "/doctors", keywords: "doctor physician specialist" },
    { label: "PHC Centers", path: "/centers", keywords: "clinic center district location" },
    { label: "Doctor Attendance", path: "/attendance", keywords: "present absent schedule" },
    { label: "Medical Records", path: "/records", keywords: "diagnosis prescription consultation" },
    { label: "Pharmacy Catalog", path: "/pharmacy", keywords: "medicine drug tablet syrup" },
    { label: "Medicine Inventory", path: "/inventory", keywords: "stock low quantity level" },
    { label: "Analytics & Reports", path: "/analytics", keywords: "charts graphs summary" },
    { label: "System Settings", path: "/settings", keywords: "profile account preferences" },
];

export function Topbar({ user, alerts = [], onOpenMobileSidebar, onLogout }) {
    const navigate = useNavigate();
    const [searchQuery, setSearchQuery] = useState("");
    const [searchFocused, setSearchFocused] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);

    const notifRef = useRef(null);
    const profileRef = useRef(null);
    const searchRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (notifRef.current && !notifRef.current.contains(e.target)) {
                setNotifOpen(false);
            }
            if (profileRef.current && !profileRef.current.contains(e.target)) {
                setProfileOpen(false);
            }
            if (searchRef.current && !searchRef.current.contains(e.target)) {
                setSearchFocused(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const displayName =
        [user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
        user?.username ||
        "User";

    const initials = displayName
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);

    const trimmedQuery = searchQuery.trim().toLowerCase();
    const matchedModules = trimmedQuery
        ? QUICK_ROUTES.filter(
              (r) =>
                  r.label.toLowerCase().includes(trimmedQuery) ||
                  r.keywords.includes(trimmedQuery)
          )
        : [];

    const handleSearchSelect = (path) => {
        setSearchQuery("");
        setSearchFocused(false);
        navigate(path);
    };

    return (
        <header className="topbar">
            <div className="topbar-left">
                <button
                    type="button"
                    className="icon-btn mobile-only"
                    onClick={onOpenMobileSidebar}
                    aria-label="Open navigation menu"
                >
                    <Menu size={20} />
                </button>
                <div className="welcome-block">
                    <p className="welcome-title">
                        Welcome, <span>{displayName}</span>
                    </p>
                    <p className="welcome-date">
                        {new Date().toLocaleDateString("en-US", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                        })}
                    </p>
                </div>
            </div>

            <div className="topbar-search-wrap" ref={searchRef}>
                <div className="topbar-search">
                    <Search size={16} className="search-icon" />
                    <input
                        type="text"
                        value={searchQuery}
                        onFocus={() => setSearchFocused(true)}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Quick jump to patients, doctors, pharmacy..."
                        aria-label="Quick navigation search"
                    />
                </div>
                {searchFocused && trimmedQuery && (
                    <div className="search-dropdown">
                        {matchedModules.length > 0 ? (
                            matchedModules.map((item) => (
                                <button
                                    key={item.path}
                                    type="button"
                                    className="search-result-item"
                                    onClick={() => handleSearchSelect(item.path)}
                                >
                                    <Search size={14} />
                                    <span>{item.label}</span>
                                </button>
                            ))
                        ) : (
                            <div className="search-empty">
                                No module matches &ldquo;{searchQuery}&rdquo;
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div className="topbar-right">
                <div className="dropdown-wrap" ref={notifRef}>
                    <button
                        type="button"
                        className="icon-btn notif-btn"
                        onClick={() => {
                            setNotifOpen((prev) => !prev);
                            setProfileOpen(false);
                        }}
                        aria-label="Notifications"
                    >
                        <Bell size={19} />
                        {alerts.length > 0 && (
                            <span className="notif-badge">
                                {alerts.length > 9 ? "9+" : alerts.length}
                            </span>
                        )}
                    </button>

                    {notifOpen && (
                        <div className="dropdown-menu notif-popover">
                            <div className="popover-header">
                                <span>System Alerts</span>
                                <span className="popover-count">{alerts.length} active</span>
                            </div>
                            <div className="popover-list">
                                {alerts.length === 0 ? (
                                    <div className="popover-empty">
                                        <CheckCircle2 size={20} className="text-teal" />
                                        <p>No active alerts right now.</p>
                                    </div>
                                ) : (
                                    alerts.map((alert, idx) => {
                                        const isCritical = alert.severity === "CRITICAL";
                                        return (
                                            <button
                                                key={idx}
                                                type="button"
                                                className={`popover-alert-item ${
                                                    isCritical ? "is-critical" : "is-warning"
                                                }`}
                                                onClick={() => {
                                                    setNotifOpen(false);
                                                    navigate(
                                                        alert.type === "LOW_STOCK"
                                                            ? "/inventory"
                                                            : "/attendance"
                                                    );
                                                }}
                                            >
                                                <span className="popover-alert-icon">
                                                    {isCritical ? (
                                                        <ShieldAlert size={16} />
                                                    ) : (
                                                        <AlertTriangle size={16} />
                                                    )}
                                                </span>
                                                <span className="popover-alert-text">
                                                    {typeof alert === "string"
                                                        ? alert
                                                        : alert.message}
                                                </span>
                                            </button>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <div className="dropdown-wrap" ref={profileRef}>
                    <button
                        type="button"
                        className="profile-trigger"
                        onClick={() => {
                            setProfileOpen((prev) => !prev);
                            setNotifOpen(false);
                        }}
                        aria-expanded={profileOpen}
                    >
                        <span className="avatar-circle">{initials}</span>
                        <span className="profile-meta">
                            <span className="profile-name">{user?.username}</span>
                            <span className="profile-role">{user?.role || "STAFF"}</span>
                        </span>
                        <ChevronDown size={15} className="profile-chevron" />
                    </button>

                    {profileOpen && (
                        <div className="dropdown-menu profile-dropdown">
                            <div className="profile-dropdown-header">
                                <strong>{displayName}</strong>
                                <span>{user?.email || "No email set"}</span>
                            </div>
                            <button
                                type="button"
                                className="dropdown-item"
                                onClick={() => {
                                    setProfileOpen(false);
                                    navigate("/settings");
                                }}
                            >
                                <Settings size={15} />
                                Account &amp; Settings
                            </button>
                            <button
                                type="button"
                                className="dropdown-item"
                                onClick={() => {
                                    setProfileOpen(false);
                                    navigate("/analytics");
                                }}
                            >
                                <BarChart3 size={15} />
                                Analytics Overview
                            </button>
                            <div className="dropdown-divider" />
                            <button
                                type="button"
                                className="dropdown-item is-danger"
                                onClick={() => {
                                    setProfileOpen(false);
                                    onLogout();
                                }}
                            >
                                <LogOut size={15} />
                                Logout
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}

