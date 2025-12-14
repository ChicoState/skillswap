const PROFILE_URL = "/api/account";

export class UserController {
  constructor(fetchImpl) {
    const globalFetch =
      typeof fetch === "function" ? fetch.bind(globalThis) : null;
    this.fetch = fetchImpl || globalFetch;
    if (!this.fetch) {
      throw new Error("Fetch API is unavailable in this environment.");
    }
    this.profile = null;
    this.lastError = "";
  }

  getError() {
    return this.lastError;
  }

  async fetchProfile() {
    this.lastError = "";
    try {
      const res = await this.fetch(PROFILE_URL, { credentials: "include" });
      if (!res.ok) {
        return this._fail("Failed to load profile.");
      }
      const data = await res.json().catch(() => null);
      this.profile = data;
      return { ok: true, profile: data, error: "" };
    } catch {
      return this._fail("Failed to load profile.");
    }
  }

  async updateProfile(input = {}) {
    this.lastError = "";
    const normalized = this._normalizePayload(input);
    if (!normalized.ok) return normalized;
    try {
      const res = await this.fetch(PROFILE_URL, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(normalized.payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const message =
          (data && typeof data === "object" && data.error) ||
          "Failed to update profile.";
        return this._fail(message);
      }
      this.profile = data;
      return { ok: true, profile: data, error: "" };
    } catch {
      return this._fail("Failed to update profile.");
    }
  }

  _normalizePayload(input = {}) {
    const displayName = this._normalizeDisplayName(input.displayName);
    if (!displayName) {
      return this._fail("Display name cannot be empty.");
    }
    const bio = this._normalizeBio(input.bio);
    const skills = this._normalizeSkills(
      input.skills ??
        input.skillsInput ??
        input.skillsText ??
        input.skillsRaw ??
        input.skillsValue,
    );
    const profileImage = this._normalizeImage(input.profileImage);
    const payload = { displayName, bio, skills, profileImage };
    return { ok: true, payload, error: "" };
  }

  _normalizeDisplayName(value) {
    const name = (value ?? "").toString().trim();
    if (!name) return "";
    return name.slice(0, 80);
  }

  _normalizeBio(value) {
    return (value ?? "").toString().trim().slice(0, 2000);
  }

  _normalizeSkills(value) {
    const items = Array.isArray(value)
      ? value
      : value === undefined || value === null
        ? []
        : `${value}`.split(/[,\n]/g);
    const cleaned = items
      .map((item) => (item ?? "").toString().trim())
      .filter(Boolean)
      .map((item) => item.slice(0, 60));
    const unique = [];
    const seen = new Set();
    for (const skill of cleaned) {
      const key = skill.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(skill);
      if (unique.length >= 20) break;
    }
    return unique;
  }

  _normalizeImage(value) {
    return (value ?? "").toString().trim();
  }

  _fail(message) {
    this.lastError = message;
    return { ok: false, profile: this.profile, error: message };
  }
}

export default UserController;