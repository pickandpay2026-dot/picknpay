const API_BASE_URL =
  typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL
    ? process.env.NEXT_PUBLIC_API_URL
    : "http://127.0.0.1:8000";

export async function apiRequest(path, options = {}) {
  const { method = "GET", body, headers = {}, query = {}, token } = options;

  const params = new URLSearchParams(query);
  const url = new URL(`${API_BASE_URL}${path}`);

  if (params.toString()) {
    url.search = params.toString();
  }

  const response = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : { message: await response.text() };

  if (!response.ok) {
    const error = new Error(
      payload.message || `Request failed with status ${response.status}`,
    );
    error.status = response.status;
    error.data = payload;
    throw error;
  }

  return payload;
}

export const http = {
  get: (path, options) => apiRequest(path, { ...options, method: "GET" }),
  post: (path, body, options) =>
    apiRequest(path, { ...options, method: "POST", body }),
  put: (path, body, options) =>
    apiRequest(path, { ...options, method: "PUT", body }),
  patch: (path, body, options) =>
    apiRequest(path, { ...options, method: "PATCH", body }),
  del: (path, options) => apiRequest(path, { ...options, method: "DELETE" }),
};

export const authApi = {
  register(userData) {
    return http.post("/api/register", userData);
  },
  login(credentials) {
    return http.post("/api/login", credentials);
  },
  me(token) {
    return http.get("/api/user", { token });
  },
  logout(token) {
    return http.post("/api/logout", undefined, { token });
  },
  forgotPassword(email) {
    return http.post("/api/forgot-password", { email });
  },
  resetPassword(payload) {
    return http.post("/api/reset-password", payload);
  },
  sendVerification(token) {
    return http.post("/api/email/verification-notification", undefined, { token });
  },
};

export default http;
