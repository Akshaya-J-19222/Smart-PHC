import { useEffect, useState } from "react";
import { CheckCircle2, Info, Loader2, Shield, UserPlus, User } from "lucide-react";
import { PageHeader } from "../components/PageHeader";
import { useAuth, useToast } from "../context/contexts";
import { authService, extractErrorMessage, phcService } from "../services/apiService";

function Settings() {
    const { user } = useAuth();
    const toast = useToast();

    const [centers, setCenters] = useState([]);
    const [regForm, setRegForm] = useState({
        username: "",
        password: "",
        email: "",
        role: "DOCTOR",
        phc: "",
    });
    const [regErrors, setRegErrors] = useState({});
    const [registering, setRegistering] = useState(false);

    useEffect(() => {
        phcService
            .list()
            .then((res) => setCenters(Array.isArray(res) ? res : []))
            .catch(() => {});
    }, []);

    const validateReg = () => {
        const errs = {};
        if (!regForm.username.trim()) errs.username = "Username is required.";
        if (!regForm.password || regForm.password.length < 6) {
            errs.password = "Password must be at least 6 characters.";
        }
        setRegErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        if (!validateReg()) return;
        setRegistering(true);
        try {
            const payload = {
                username: regForm.username.trim(),
                password: regForm.password,
                email: regForm.email.trim() || "",
                role: regForm.role,
                phc: regForm.phc ? Number(regForm.phc) : null,
            };
            const created = await authService.registerUser(payload);
            toast.success(`User "${created.username}" registered with role ${created.role}.`);
            setRegForm({ username: "", password: "", email: "", role: "DOCTOR", phc: "" });
            setRegErrors({});
        } catch (err) {
            toast.error(
                extractErrorMessage(
                    err,
                    "User registration failed (Admin permission is required by backend)."
                )
            );
        } finally {
            setRegistering(false);
        }
    };

    const assignedPhc = centers.find((c) => c.id === user?.phc);

    return (
        <div className="page-container">
            <PageHeader
                title="Settings & Account"
                subtitle="View your authenticated profile, register system accounts (Admin), and inspect API status"
            />

            <div className="settings-grid">
                <div className="card">
                    <div className="card-header">
                        <div className="cell-inline">
                            <User size={19} className="text-primary" />
                            <h3 className="card-title">Current User Profile</h3>
                        </div>
                        <span className="badge badge-blue">{user?.role || "STAFF"}</span>
                    </div>

                    <div className="profile-kv-grid">
                        <div className="kv-item">
                            <span className="kv-label">User ID</span>
                            <span className="kv-value">#{user?.id ?? "—"}</span>
                        </div>
                        <div className="kv-item">
                            <span className="kv-label">Username</span>
                            <span className="kv-value">{user?.username || "—"}</span>
                        </div>
                        <div className="kv-item">
                            <span className="kv-label">Full Name</span>
                            <span className="kv-value">
                                {[user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
                                    "Not set"}
                            </span>
                        </div>
                        <div className="kv-item">
                            <span className="kv-label">Email Address</span>
                            <span className="kv-value">{user?.email || "Not set"}</span>
                        </div>
                        <div className="kv-item">
                            <span className="kv-label">Role</span>
                            <span className="kv-value">{user?.role || "STAFF"}</span>
                        </div>
                        <div className="kv-item">
                            <span className="kv-label">Assigned PHC</span>
                            <span className="kv-value">
                                {assignedPhc
                                    ? `${assignedPhc.name} (${assignedPhc.district})`
                                    : user?.phc
                                    ? `PHC #${user.phc}`
                                    : "All / Unassigned"}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <div className="cell-inline">
                            <UserPlus size={19} className="text-teal" />
                            <h3 className="card-title">Register New User (Admin)</h3>
                        </div>
                        <span className="badge badge-teal">POST /api/auth/register/</span>
                    </div>

                    <form onSubmit={handleRegister} className="modal-form" noValidate>
                        <div className="form-grid-2">
                            <div className="form-group">
                                <label htmlFor="reg-username">Username *</label>
                                <input
                                    id="reg-username"
                                    type="text"
                                    value={regForm.username}
                                    onChange={(e) =>
                                        setRegForm({ ...regForm, username: e.target.value })
                                    }
                                    placeholder="e.g., dr.mehta"
                                />
                                {regErrors.username && (
                                    <span className="field-error">{regErrors.username}</span>
                                )}
                            </div>

                            <div className="form-group">
                                <label htmlFor="reg-password">Password *</label>
                                <input
                                    id="reg-password"
                                    type="password"
                                    value={regForm.password}
                                    onChange={(e) =>
                                        setRegForm({ ...regForm, password: e.target.value })
                                    }
                                    placeholder="Min. 6 characters"
                                />
                                {regErrors.password && (
                                    <span className="field-error">{regErrors.password}</span>
                                )}
                            </div>

                            <div className="form-group">
                                <label htmlFor="reg-email">Email</label>
                                <input
                                    id="reg-email"
                                    type="email"
                                    value={regForm.email}
                                    onChange={(e) =>
                                        setRegForm({ ...regForm, email: e.target.value })
                                    }
                                    placeholder="user@phc.gov"
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="reg-role">Role *</label>
                                <select
                                    id="reg-role"
                                    value={regForm.role}
                                    onChange={(e) =>
                                        setRegForm({ ...regForm, role: e.target.value })
                                    }
                                >
                                    <option value="ADMIN">Admin</option>
                                    <option value="DOCTOR">Doctor</option>
                                    <option value="STAFF">Staff</option>
                                </select>
                            </div>
                        </div>

                        <div className="form-group">
                            <label htmlFor="reg-phc">Assigned PHC (Optional)</label>
                            <select
                                id="reg-phc"
                                value={regForm.phc}
                                onChange={(e) => setRegForm({ ...regForm, phc: e.target.value })}
                            >
                                <option value="">None / Global</option>
                                {centers.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name} ({c.district})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <button type="submit" className="btn btn-primary" disabled={registering}>
                            {registering && <Loader2 size={16} className="spin" />}
                            Create User Account
                        </button>
                    </form>
                </div>
            </div>

            <div className="card">
                <div className="card-header">
                    <div className="cell-inline">
                        <Shield size={19} className="text-navy" />
                        <h3 className="card-title">Backend API Capabilities &amp; Notes</h3>
                    </div>
                </div>
                <div className="capabilities-list">
                    <div className="capability-item">
                        <CheckCircle2 size={17} className="text-teal" />
                        <div>
                            <strong>Connected Modules:</strong> JWT Auth (login, refresh, profile,
                            admin register), PHC Centers, Doctors, Attendance, Patients, Medical
                            Records, Medicines, Inventory Stock, and Analytics Summary are all live.
                        </div>
                    </div>
                    <div className="capability-item">
                        <Info size={17} className="text-primary" />
                        <div>
                            <strong>Features Pending Backend Endpoints:</strong> Self-service profile
                            editing, password reset/change, and a user-directory listing endpoint
                            (for picking users by name when creating Doctor profiles) are not yet
                            exposed by the Django backend.
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Settings;
