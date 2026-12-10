import { useCallback, useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { useAuth } from "../context/contexts";
import { analyticsService } from "../services/apiService";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function Layout() {
    const { user, logout } = useAuth();
    const [collapsed, setCollapsed] = useState(() => {
        return localStorage.getItem("smartphc_sidebar_collapsed") === "true";
    });
    const [mobileOpen, setMobileOpen] = useState(false);
    const [alerts, setAlerts] = useState([]);

    const toggleCollapse = () => {
        setCollapsed((prev) => {
            const next = !prev;
            localStorage.setItem("smartphc_sidebar_collapsed", String(next));
            return next;
        });
    };

    const refreshAlerts = useCallback(async () => {
        try {
            const data = await analyticsService.getSummary();
            setAlerts(data?.alerts || []);
        } catch {
            // Silently ignore in topbar background refresh; page components handle errors explicitly.
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        analyticsService
            .getSummary()
            .then((data) => {
                if (!cancelled) setAlerts(data?.alerts || []);
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <div className={`app-shell ${collapsed ? "sidebar-is-collapsed" : ""}`}>
            <Sidebar
                collapsed={collapsed}
                onToggleCollapse={toggleCollapse}
                mobileOpen={mobileOpen}
                onCloseMobile={() => setMobileOpen(false)}
                onLogout={logout}
            />

            <div className="app-main">
                <Topbar
                    user={user}
                    alerts={alerts}
                    onOpenMobileSidebar={() => setMobileOpen(true)}
                    onLogout={logout}
                />

                <main className="app-content">
                    <Outlet context={{ refreshAlerts }} />
                </main>
            </div>
        </div>
    );
}
