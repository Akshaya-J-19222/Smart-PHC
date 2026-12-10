import { NavLink } from "react-router-dom";
import {
    BarChart3,
    Building2,
    CalendarCheck,
    FileText,
    LayoutDashboard,
    LogOut,
    Menu,
    Package,
    Pill,
    Settings,
    Stethoscope,
    Users,
    X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";

const NAV_ITEMS = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/patients", label: "Patients", icon: Users },
    { to: "/doctors", label: "Doctors", icon: Stethoscope },
    { to: "/centers", label: "PHC Centers", icon: Building2 },
    { to: "/attendance", label: "Attendance", icon: CalendarCheck },
    { to: "/records", label: "Medical Records", icon: FileText },
    { to: "/pharmacy", label: "Pharmacy", icon: Pill },
    { to: "/inventory", label: "Inventory", icon: Package },
    { to: "/analytics", label: "Analytics", icon: BarChart3 },
    { to: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar({
    collapsed,
    onToggleCollapse,
    mobileOpen,
    onCloseMobile,
    onLogout,
}) {
    return (
        <>
            {mobileOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={onCloseMobile}
                    aria-hidden="true"
                />
            )}

            <aside
                className={`sidebar ${collapsed ? "is-collapsed" : ""} ${
                    mobileOpen ? "is-mobile-open" : ""
                }`}
            >
                <div className="sidebar-brand">
                    <div className="brand-mark">
                        <BrandLogo size={34} />
                        {!collapsed && (
                            <div className="brand-text">
                                <span className="brand-name">Smart PHC</span>
                                <span className="brand-tag">Healthcare Suite</span>
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        className="sidebar-toggle-btn desktop-only"
                        onClick={onToggleCollapse}
                        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    >
                        <Menu size={18} />
                    </button>

                    <button
                        type="button"
                        className="sidebar-toggle-btn mobile-only"
                        onClick={onCloseMobile}
                        aria-label="Close navigation menu"
                    >
                        <X size={18} />
                    </button>
                </div>

                <nav className="sidebar-nav" aria-label="Main navigation">
                    {NAV_ITEMS.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.end}
                                onClick={onCloseMobile}
                                title={collapsed ? item.label : undefined}
                                className={({ isActive }) =>
                                    `sidebar-link ${isActive ? "is-active" : ""}`
                                }
                            >
                                <span className="sidebar-link-icon">
                                    <Icon size={19} />
                                </span>
                                {!collapsed && (
                                    <span className="sidebar-link-label">{item.label}</span>
                                )}
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="sidebar-footer">
                    <button
                        type="button"
                        className="sidebar-link sidebar-logout"
                        onClick={onLogout}
                        title={collapsed ? "Logout" : undefined}
                    >
                        <span className="sidebar-link-icon">
                            <LogOut size={19} />
                        </span>
                        {!collapsed && <span className="sidebar-link-label">Logout</span>}
                    </button>
                </div>
            </aside>
        </>
    );
}

