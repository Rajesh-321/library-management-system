/**
 * Thin fetch wrapper that talks to the Spring Boot REST API and
 * automatically attaches the JWT stored in localStorage after login.
 */
const API_BASE_URL = "http://localhost:8080/api";

const Api = {
  token() {
    return localStorage.getItem("lms_token");
  },

  isAuthenticated() {
    return !!this.token();
  },

  saveSession(token, username, role) {
    localStorage.setItem("lms_token", token);
    localStorage.setItem("lms_username", username);
    localStorage.setItem("lms_role", role);
  },

  clearSession() {
    localStorage.removeItem("lms_token");
    localStorage.removeItem("lms_username");
    localStorage.removeItem("lms_role");
  },

  async request(method, path, body) {
    const headers = { "Content-Type": "application/json" };
    const token = this.token();
    if (token) headers["Authorization"] = "Bearer " + token;

    const response = await fetch(API_BASE_URL + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (response.status === 401) {
      this.clearSession();
      if (!location.pathname.endsWith("index.html") && !location.pathname.endsWith("register.html") && location.pathname !== "/") {
        window.location.href = "index.html";
      }
      throw new Error("Session expired. Please sign in again.");
    }

    let data = null;
    const text = await response.text();
    if (text) {
      try { data = JSON.parse(text); } catch (e) { data = text; }
    }

    if (!response.ok) {
      const message = (data && data.message) ? data.message : `Request failed (${response.status})`;
      throw new Error(message);
    }

    return data;
  },

  get(path) { return this.request("GET", path); },
  post(path, body) { return this.request("POST", path, body); },
  put(path, body) { return this.request("PUT", path, body); },
  del(path) { return this.request("DELETE", path); },
};

// Guard dashboard-only pages: redirect to login if no token present.
if (location.pathname.endsWith("dashboard.html") && !Api.isAuthenticated()) {
  window.location.href = "index.html";
}
