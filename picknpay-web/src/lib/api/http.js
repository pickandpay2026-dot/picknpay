const API_BASE_URL =
  typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL
    ? process.env.NEXT_PUBLIC_API_URL
    : "http://127.0.0.1:8000";

export async function apiRequest(path, options = {}) {
  const { method = "GET", body, headers = {}, query = {} } = options;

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
  del: (path, options) => apiRequest(path, { ...options, method: "DELETE" }),
};

export default http;
