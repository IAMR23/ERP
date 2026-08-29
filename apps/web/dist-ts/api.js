const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/v1";
export function getSession() {
    const raw = localStorage.getItem("pos.session");
    return raw ? JSON.parse(raw) : null;
}
export function setSession(session) {
    if (session) {
        localStorage.setItem("pos.session", JSON.stringify(session));
    }
    else {
        localStorage.removeItem("pos.session");
    }
}
export async function api(path, init = {}) {
    const session = getSession();
    const headers = new Headers(init.headers);
    if (!(init.body instanceof FormData)) {
        headers.set("Content-Type", "application/json");
    }
    if (session?.accessToken) {
        headers.set("Authorization", `Bearer ${session.accessToken}`);
    }
    const response = await fetch(`${apiUrl}${path}`, { ...init, headers });
    if (!response.ok) {
        const error = (await response.json().catch(() => null));
        throw new Error(error?.message ?? "Error de comunicacion");
    }
    if (response.status === 204) {
        return undefined;
    }
    return (await response.json());
}
export function toQuery(params) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== "") {
            query.set(key, String(value));
        }
    });
    const text = query.toString();
    return text ? `?${text}` : "";
}
