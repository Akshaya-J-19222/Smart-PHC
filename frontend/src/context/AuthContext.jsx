import { useCallback, useEffect, useState } from "react";
import { clearStoredTokens, getStoredToken } from "../api";
import { authService } from "../services/apiService";
import { AuthContext } from "./contexts";

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [initializing, setInitializing] = useState(() =>
        Boolean(getStoredToken("access_token"))
    );

    const logout = useCallback(() => {
        clearStoredTokens();
        setUser(null);
    }, []);

    useEffect(() => {
        let cancelled = false;
        const token = getStoredToken("access_token");

        if (token) {
            authService
                .getProfile()
                .then((profile) => {
                    if (!cancelled) setUser(profile);
                })
                .catch(() => {
                    if (!cancelled) {
                        clearStoredTokens();
                        setUser(null);
                    }
                })
                .finally(() => {
                    if (!cancelled) setInitializing(false);
                });
        }

        const handleExpired = () => {
            setUser(null);
        };
        window.addEventListener("smartphc:auth-expired", handleExpired);
        return () => {
            cancelled = true;
            window.removeEventListener("smartphc:auth-expired", handleExpired);
        };
    }, []);

    const login = useCallback(async ({ username, password, rememberMe = true }) => {
        const tokens = await authService.login({ username, password });
        clearStoredTokens();
        const storage = rememberMe ? localStorage : sessionStorage;
        storage.setItem("access_token", tokens.access);
        storage.setItem("refresh_token", tokens.refresh);

        const profile = await authService.getProfile();
        setUser(profile);
        return profile;
    }, []);

    return (
        <AuthContext.Provider value={{ user, setUser, initializing, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}
