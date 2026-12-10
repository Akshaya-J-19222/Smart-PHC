import API from "../api";

/**
 * Normalizes Django REST Framework error responses into a readable string.
 */
export function extractErrorMessage(error, fallback = "An unexpected error occurred.") {
    const data = error?.response?.data;
    if (!data) {
        if (error?.message === "Network Error") {
            return "Unable to reach the server. Please verify the Django backend is running.";
        }
        return error?.message || fallback;
    }

    if (typeof data === "string") return data;
    if (data.detail) return String(data.detail);
    if (data.error) return String(data.error);
    if (Array.isArray(data.non_field_errors) && data.non_field_errors.length > 0) {
        return data.non_field_errors.join(" ");
    }

    if (typeof data === "object") {
        const messages = [];
        for (const [field, val] of Object.entries(data)) {
            const label = field.replace(/_/g, " ");
            if (Array.isArray(val)) {
                messages.push(`${label}: ${val.join(", ")}`);
            } else if (typeof val === "string") {
                messages.push(`${label}: ${val}`);
            }
        }
        if (messages.length > 0) return messages.join(" | ");
    }

    return fallback;
}

function createCrudService(resourcePath) {
    return {
        list: (params = {}) => API.get(resourcePath, { params }).then((res) => res.data),
        retrieve: (id) => API.get(`${resourcePath}${id}/`).then((res) => res.data),
        create: (payload) => API.post(resourcePath, payload).then((res) => res.data),
        update: (id, payload) => API.put(`${resourcePath}${id}/`, payload).then((res) => res.data),
        patch: (id, payload) => API.patch(`${resourcePath}${id}/`, payload).then((res) => res.data),
        remove: (id) => API.delete(`${resourcePath}${id}/`).then((res) => res.data),
    };
}

export const authService = {
    login: (credentials) => API.post("auth/login/", credentials).then((res) => res.data),
    getProfile: () => API.get("auth/profile/").then((res) => res.data),
    registerUser: (payload) => API.post("auth/register/", payload).then((res) => res.data),
};

export const analyticsService = {
    getSummary: () => API.get("analytics/summary/").then((res) => res.data),
};

export const phcService = createCrudService("phc/centers/");
export const doctorService = {
    ...createCrudService("phc/doctors/"),
    getMyProfile: () => API.get("phc/doctors/my_profile/").then((res) => res.data),
};
export const attendanceService = createCrudService("phc/attendance/");
export const patientService = createCrudService("phc/patients/");
export const recordService = createCrudService("phc/records/");
export const medicineService = createCrudService("pharmacy/medicines/");
export const stockService = createCrudService("pharmacy/stock/");

