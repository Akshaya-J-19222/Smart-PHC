import axios from "axios";

const API = axios.create({
    baseURL: "http://127.0.0.1:8000/api/",
    headers: {
        "Content-Type": "application/json",
    },
});

export function getStoredToken(key) {
    return localStorage.getItem(key) || sessionStorage.getItem(key);
}

export function clearStoredTokens() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    sessionStorage.removeItem("access_token");
    sessionStorage.removeItem("refresh_token");
}

API.interceptors.request.use((config) => {
    const token = getStoredToken("access_token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

let isRefreshing = false;
let refreshSubscribers = [];

function onTokenRefreshed(newToken) {
    refreshSubscribers.forEach((callback) => callback(newToken));
    refreshSubscribers = [];
}

function onRefreshFailed() {
    refreshSubscribers.forEach((callback) => callback(null));
    refreshSubscribers = [];
}

API.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        if (
            error.response?.status === 401 &&
            originalRequest &&
            !originalRequest._retry &&
            !originalRequest.url?.includes("auth/login/") &&
            !originalRequest.url?.includes("auth/refresh/")
        ) {
            const refreshToken = getStoredToken("refresh_token");
            if (!refreshToken) {
                clearStoredTokens();
                return Promise.reject(error);
            }

            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    refreshSubscribers.push((newToken) => {
                        if (!newToken) {
                            reject(error);
                            return;
                        }
                        originalRequest.headers.Authorization = `Bearer ${newToken}`;
                        resolve(API(originalRequest));
                    });
                });
            }

            originalRequest._retry = true;
            isRefreshing = true;

            try {
                const { data } = await axios.post(
                    "http://127.0.0.1:8000/api/auth/refresh/",
                    { refresh: refreshToken },
                    { headers: { "Content-Type": "application/json" } }
                );

                const storage = localStorage.getItem("refresh_token")
                    ? localStorage
                    : sessionStorage;
                storage.setItem("access_token", data.access);

                isRefreshing = false;
                onTokenRefreshed(data.access);

                originalRequest.headers.Authorization = `Bearer ${data.access}`;
                return API(originalRequest);
            } catch (refreshError) {
                isRefreshing = false;
                onRefreshFailed();
                clearStoredTokens();
                window.dispatchEvent(new CustomEvent("smartphc:auth-expired"));
                return Promise.reject(refreshError);
            }
        }

        return Promise.reject(error);
    }
);

export default API;
