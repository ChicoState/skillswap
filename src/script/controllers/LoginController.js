const LOGIN_URL = "/auth/login";
const SIGNUP_URL = "/auth/signup";
const LOGOUT_URL = "/auth/logout";
const SESSION_URL = "/auth/me";

export class LoginController {
  constructor(fetchImpl) {
    const globalFetch =
      typeof fetch === "function" ? fetch.bind(globalThis) : null;
    this.fetch = fetchImpl || globalFetch;
    if (!this.fetch) {
      throw new Error("Fetch API is unavailable in this environment.");
    }
    this.session = null;
    this.lastError = "";
  }

  getError() {
    return this.lastError;
  }

  async signup(username, password) {
    return this._authFlow(SIGNUP_URL, username, password, { mode: "signup" });
  }

  async login(username, password) {
    return this._authFlow(LOGIN_URL, username, password, { mode: "login" });
  }

  async logout() {
    this.lastError = "";
    try {
      await this.fetch(LOGOUT_URL, {
        method: "POST",
        credentials: "include",
      });
      this.session = null;
      return { ok: true, error: "" };
    } catch (err) {
      return this._fail(err?.message || "Logout failed.");
    }
  }

  async fetchSession() {
    this.lastError = "";
    try {
      const res = await this.fetch(SESSION_URL, { credentials: "include" });
      if (!res.ok) {
        return this._fail("Unable to verify session.");
      }
      const data = await res.json().catch(() => null);
      this.session = data || null;
      return { ok: true, session: this.session, error: "" };
    } catch (err) {
      return this._fail("Unable to verify session.");
    }
  }

  _normalizeCredentials(input, password) {
    if (typeof input === "object" && input !== null) {
      return {
        username: (input.username ?? "").toString().trim(),
        password: (input.password ?? "").toString().trim(),
      };
    }
    return {
      username: (input ?? "").toString().trim(),
      password: (password ?? "").toString().trim(),
    };
  }

  _validateCredentials(credentials, mode) {
    if (!credentials.username || !credentials.password) {
      return "Please enter a username and password.";
    }
    if (mode === "signup" && credentials.password.length < 6) {
      return "Password must be at least 6 characters.";
    }
    return "";
  }

  async _authFlow(url, username, password, options = {}) {
    const credentials = this._normalizeCredentials(username, password);
    const validationError = this._validateCredentials(
      credentials,
      options.mode,
    );
    if (validationError) {
      return this._fail(validationError);
    }
    return this._requestAuth(url, credentials);
  }

  async _requestAuth(url, credentials) {
    this.lastError = "";
    try {
      const res = await this.fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(credentials),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message =
          (data && typeof data === "object" && data.error) ||
          "Authentication failed.";
        return this._fail(message);
      }
      this.session = data || null;
      return { ok: true, session: this.session, error: "" };
    } catch (err) {
      return this._fail(err?.message || "Authentication failed.");
    }
  }

  _fail(message) {
    this.session = null;
    this.lastError = message;
    return { ok: false, session: null, error: message };
  }
}

export default LoginController;