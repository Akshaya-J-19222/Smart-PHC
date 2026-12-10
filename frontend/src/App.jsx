import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Layout } from "./components/Layout";
import { AuthProvider } from "./context/AuthContext";
import { useAuth } from "./context/contexts";
import { ToastProvider } from "./context/ToastContext";
import Analytics from "./pages/Analytics";
import Attendance from "./pages/Attendance";
import Dashboard from "./pages/Dashboard";
import Doctors from "./pages/Doctors";
import Inventory from "./pages/Inventory";
import Login from "./pages/Login";
import MedicalRecords from "./pages/MedicalRecords";
import Patients from "./pages/Patients";
import Pharmacy from "./pages/Pharmacy";
import PHCCenters from "./pages/PHCCenters";
import Settings from "./pages/Settings";
import "./App.css";

function AppRoutes() {
    const { user, initializing } = useAuth();

    if (initializing) {
        return (
            <div className="app-boot-screen">
                <Loader2 size={32} className="spin text-primary" />
                <p>Restoring Smart PHC session...</p>
            </div>
        );
    }

    if (!user) {
        return (
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
        );
    }

    return (
        <Routes>
            <Route element={<Layout />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/patients" element={<Patients />} />
                <Route path="/doctors" element={<Doctors />} />
                <Route path="/centers" element={<PHCCenters />} />
                <Route path="/attendance" element={<Attendance />} />
                <Route path="/records" element={<MedicalRecords />} />
                <Route path="/pharmacy" element={<Pharmacy />} />
                <Route path="/inventory" element={<Inventory />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/settings" element={<Settings />} />
            </Route>
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

function App() {
    return (
        <ToastProvider>
            <AuthProvider>
                <BrowserRouter>
                    <AppRoutes />
                </BrowserRouter>
            </AuthProvider>
        </ToastProvider>
    );
}

export default App;
