/* FILE HEADER
 * AUTHOR: Ethan Harris | CREATED: 09/26/2025
 * UPDATED: 11/03/2025 | BY: Ethan Harris | COMMENTS: Added posts + secure password (salted SHA-256) helpers
 * FILE DESCRIPTION: A basic User Profile object that stores a username, email, bio, posts, and password hash
 */

//TO DO (DONE): create a data structure that stores posts made by this user profile (below UserProfile class)

class UserProfile
{
    //UserProfile constructor with username, email, and bio
    constructor(_username, _email, _bio)
    {
        this.username = _username;
        this.email = _email;
        this.bio = _bio;
        this.tokens = 5;        //starting credits?
        this.reputation = 0;     //grows as they swap more, differentiate from tokens
        this.activeSwaps = 0;

        // --- Password (salted SHA-256) ---
        // { salt: base64, hash: hex }  // kept private to the class; not emitted in toJSON()
        this._password = null;

        // --- Posts data structure ---
        // { id, title, author, skills, desc, contact, createdAt, updatedAt }
        this.posts = [];
        this._postSeq = 1;
    }

    // ========= Getters =========
    GetUsername() { return this.username; }
    GetEmail() { return this.email; }
    GetBio() { return this.bio; }

    // Do NOT expose raw password; provide capability checks only
    HasPassword() { return !!this._password; }

    GetPosts() { return [...this.posts]; }
    GetPostById(postId) { return this.posts.find(p => p.id === String(postId)) || null; }

    // ========= Setters =========
    SetUsername(newUsername) { this.username = newUsername; }
    SetEmail(newEmail) { this.email = newEmail; }
    SetBio(newBio) { this.bio = newBio; }

    AddTokens(amount) { this.tokens += amount; }

    SpendToken() {
        if (this.tokens > 0) this.tokens--;
        else console.warn(`${this.username} has no tokens left.`);
    }

    IncreaseReputation(amount = 1) {
        this.reputation += amount;
        console.log(`${this.username}'s reputation increased to ${this.reputation}`);
    }

    CanOpenNewSwap() {
        const maxSwaps = Math.floor(this.reputation / 2) + 3; // e.g., starts with 3 swaps, +1 every 2 rep
        return this.activeSwaps < maxSwaps;
    }

    // ========= Password API (async) =========
    /**
     * Securely sets the password using salted SHA-256 (Web Crypto if available).
     * @param {string} raw
     * @returns {Promise<boolean>}
     */
    async SetPassword(raw) {
        if (typeof raw !== "string" || !raw.length) {
            throw new Error("Password must be a non-empty string.");
        }
        const salt = this.#randomSalt(16);
        const hash = await this.#sha256Hex(this.#concatSaltAndPassword(salt, raw));
        this._password = { salt: this.#toB64(salt), hash };
        return true;
    }

    /**
     * Verifies a provided password against stored salted hash.
     * @param {string} raw
     * @returns {Promise<boolean>}
     */
    async VerifyPassword(raw) {
        if (!this._password) return false;
        const salt = this.#fromB64(this._password.salt);
        const hash = await this.#sha256Hex(this.#concatSaltAndPassword(salt, raw));
        return hash === this._password.hash;
    }

    /**
     * Change password by verifying the old one first.
     * @returns {Promise<boolean>}
     */
    async ChangePassword(oldRaw, newRaw) {
        const ok = await this.VerifyPassword(oldRaw);
        if (!ok) return false;
        return this.SetPassword(newRaw);
    }

    /**
     * Clear password (e.g., account reset / unlink).
     */
    ClearPassword() {
        this._password = null;
    }

    // ========= Posts API =========

    /**
     * AddPost - creates and stores a new post for this profile.
     * Accepts handler-style fields OR generic and normalizes.
     */
    AddPost(data = {}) {
        const now = new Date().toISOString();

        const normalized = this.#normalizePostInput(data);

        const post = {
            id: `${Date.now()}-${this._postSeq++}`,
            title: normalized.title ?? "",
            author: normalized.author ?? (this.username ?? ""),
            skills: normalized.skills ?? "",
            desc: normalized.desc ?? "",
            contact: normalized.contact ?? "",
            createdAt: now,
            updatedAt: now
        };

        this.posts.push(post);
        return post;
    }

    RemovePost(postId) {
        const idStr = String(postId);
        const idx = this.posts.findIndex(p => p.id === idStr);
        if (idx === -1) return false;
        this.posts.splice(idx, 1);
        return true;
    }

    UpdatePost(postId, changes = {}) {
        const post = this.GetPostById(postId);
        if (!post) return null;

        const normalized = this.#normalizePostInput(changes, /*forUpdate*/ true);

        if (normalized.title !== undefined) post.title = normalized.title;
        if (normalized.author !== undefined) post.author = normalized.author;
        if (normalized.skills !== undefined) post.skills = normalized.skills;
        if (normalized.desc !== undefined) post.desc = normalized.desc;
        if (normalized.contact !== undefined) post.contact = normalized.contact;

        post.updatedAt = new Date().toISOString();
        return post;
    }

    // ========= Private helpers =========
    #normalizePostInput(input = {}, forUpdate = false) {
        const out = {};

        if ('title' in input) out.title = input.title;

        if ('author' in input) out.author = input.author;
        else if (!forUpdate) out.author = this.username ?? "";

        if ('skills' in input) out.skills = input.skills;
        else if (Array.isArray(input.tags)) out.skills = input.tags.join(", ");

        if ('desc' in input) out.desc = input.desc;
        else if ('body' in input) out.desc = input.body;

        if ('contact' in input) out.contact = input.contact;

        return out;
    }

    #concatSaltAndPassword(saltUint8, raw) {
        const enc = new TextEncoder();
        const pw = enc.encode(raw);
        const combined = new Uint8Array(saltUint8.length + pw.length);
        combined.set(saltUint8, 0);
        combined.set(pw, saltUint8.length);
        return combined;
    }

    #randomSalt(len = 16) {
        const salt = new Uint8Array(len);
        (globalThis.crypto?.getRandomValues
            ? globalThis.crypto.getRandomValues(salt)
            : this.#fallbackRandomBytes(salt));
        return salt;
    }

    #fallbackRandomBytes(buf) {
        // Very weak fallback for dev only; try not to hit this path.
        for (let i = 0; i < buf.length; i++) buf[i] = Math.floor(Math.random() * 256);
    }

    async #sha256Hex(uint8) {
        if (globalThis.crypto?.subtle?.digest) {
            const digest = await globalThis.crypto.subtle.digest("SHA-256", uint8);
            return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, "0")).join("");
        }
        // Dev-only fallback: simple (insecure) hash; avoid in production.
        console.warn("crypto.subtle not available; using weak hash fallback.");
        let x = 0;
        for (let i = 0; i < uint8.length; i++) x = (x * 33) ^ uint8[i];
        return (x >>> 0).toString(16).padStart(8, "0");
    }

    #toB64(uint8) {
        // Browser-safe base64
        let s = "";
        for (let i = 0; i < uint8.length; i++) s += String.fromCharCode(uint8[i]);
        return btoa(s);
    }

    #fromB64(b64) {
        const s = atob(b64);
        const out = new Uint8Array(s.length);
        for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
        return out;
    }
}

export default UserProfile;
