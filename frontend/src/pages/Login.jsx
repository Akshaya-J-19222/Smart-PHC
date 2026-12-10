import { useState } from "react";
import {
    Activity,
    AlertCircle,
    Eye,
    EyeOff,
    Lock,
    Loader2,
    ShieldCheck,
    Stethoscope,
    User,
} from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import { useAuth, useToast } from "../context/contexts";
import { extractErrorMessage } from "../services/apiService";

function Login({ onLogin }) {
    const { login } = useAuth();
    const toast = useToast();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");

        if (!username.trim() || !password) {
            setError("Please enter both username and password.");
            return;
        }

        setLoading(true);
        try {
            const profile = await login({
                username: username.trim(),
                password,
                rememberMe,
            });
            toast.success(`Signed in as ${profile.username}`, "Welcome to Smart PHC");
            if (onLogin) onLogin(profile);
        } catch (err) {
            const status = err?.response?.status;
            if (status === 401 || status === 400) {
                setError("Invalid username or password. Please verify your credentials.");
            } else {
                setError(extractErrorMessage(err, "Unable to sign in. Please try again."));
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-hero">
                <div className="login-hero-bg" aria-hidden="true" />
                <div className="login-hero-content">
                    <div className="login-hero-badge">
                        <Activity size={15} />
                        <span>Primary Healthcare Network Operations</span>
                    </div>

                    <h1 className="login-hero-title">
                        Unified Clinical, Staff &amp; Pharmacy Intelligence for Primary Health Centres.
                    </h1>
                    <p className="login-hero-subtitle">
                        Monitor doctor attendance, manage patient consultations, and track
                        critical medicine inventory across every district center in real time.
                    </p>

                    <div className="login-illustration-card" aria-hidden="true">
                        <svg viewBox="0 0 420 220" className="login-svg" fill="none">
                            <defs>
                                <linearGradient id="cardGlow" x1="0" y1="0" x2="420" y2="220" gradientUnits="userSpaceOnUse">
                                    <stop offset="0%" stopColor="rgba(255,255,255,0.18)" />
                                    <stop offset="100%" stopColor="rgba(255,255,255,0.04)" />
                                </linearGradient>
                            </defs>
                            <rect x="8" y="10" width="404" height="200" rx="18" fill="url(#cardGlow)" stroke="rgba(255,255,255,0.22)" />
                            {/* Hospital / PHC silhouette */}
                            <rect x="34" y="54" width="122" height="128" rx="12" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.25)" />
                            <rect x="78" y="34" width="34" height="24" rx="6" fill="#38bdf8" />
                            <path d="M95 40V52M89 46H101" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                            <rect x="52" y="76" width="24" height="22" rx="4" fill="rgba(255,255,255,0.28)" />
                            <rect x="84" y="76" width="24" height="22" rx="4" fill="rgba(255,255,255,0.28)" />
                            <rect x="116" y="76" width="24" height="22" rx="4" fill="rgba(255,255,255,0.28)" />
                            <rect x="52" y="108" width="24" height="22" rx="4" fill="rgba(255,255,255,0.28)" />
                            <rect x="84" y="108" width="24" height="22" rx="4" fill="rgba(255,255,255,0.28)" />
                            <rect x="116" y="108" width="24" height="22" rx="4" fill="rgba(255,255,255,0.28)" />
                            <rect x="80" y="144" width="30" height="38" rx="5" fill="#2dd4bf" fillOpacity="0.85" />
                            {/* Heartbeat monitor */}
                            <rect x="178" y="42" width="210" height="76" rx="12" fill="rgba(15,23,42,0.45)" stroke="rgba(255,255,255,0.2)" />
                            <path
                                d="M194 84H224L236 62L250 100L264 72L276 84H310L322 66L334 94L344 84H372"
                                stroke="#2dd4bf"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                            {/* Mini analytics bars */}
                            <rect x="178" y="132" width="210" height="50" rx="12" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.2)" />
                            <rect x="198" y="156" width="18" height="16" rx="4" fill="#38bdf8" />
                            <rect x="226" y="146" width="18" height="26" rx="4" fill="#2dd4bf" />
                            <rect x="254" y="150" width="18" height="22" rx="4" fill="#38bdf8" />
                            <rect x="282" y="140" width="18" height="32" rx="4" fill="#2dd4bf" />
                            <rect x="310" y="148" width="18" height="24" rx="4" fill="#38bdf8" />
                            <rect x="338" y="143" width="18" height="29" rx="4" fill="#a7f3d0" />
                        </svg>
                    </div>

                    <div className="login-highlights">
                        <div className="login-highlight-item">
                            <Stethoscope size={17} />
                            <span>Live Doctor Attendance</span>
                        </div>
                        <div className="login-highlight-item">
                            <ShieldCheck size={17} />
                            <span>JWT Role-Secured Portal</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="login-panel">
                <div className="login-card">
                    <div className="login-brand-header">
                        <BrandLogo size={42} />
                        <div>
                            <h2 className="login-brand-name">Smart PHC</h2>
                            <p className="login-brand-sub">Primary Healthcare Management System</p>
                        </div>
                    </div>

                    <div className="login-heading">
                        <h3>Sign in to your workspace</h3>
                        <p>Enter your authorized PHC credentials to continue.</p>
                    </div>

                    <form className="login-form-modern" onSubmit={handleLogin} noValidate>
                        <div className="form-group">
                            <label htmlFor="login-username">Username</label>
                            <div className="input-with-icon">
                                <User size={17} className="field-icon" />
                                <input
                                    id="login-username"
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="Enter your username"
                                    autoComplete="username"
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label htmlFor="login-password">Password</label>
                            <div className="input-with-icon">
                                <Lock size={17} className="field-icon" />
                                <input
                                    id="login-password"
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    required
                                />
                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                                </button>
                            </div>
                        </div>

                        <div className="login-options">
                            <label className="checkbox-label">
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                />
                                <span>Remember session on this device</span>
                            </label>
                        </div>

                        {error && (
                            <div className="form-alert-error" role="alert">
                                <AlertCircle size={16} />
                                <span>{error}</span>
                            </div>
                        )}

                        <button
                            type="submit"
                            className="btn btn-primary btn-lg btn-full"
                            disabled={loading}
                        >
                            {loading && <Loader2 size={18} className="spin" />}
                            {loading ? "Authenticating..." : "Sign In to Dashboard"}
                        </button>
                    </form>

                    <div className="login-footer-note">
                        <span>Protected by Django SimpleJWT Authentication</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Login;
