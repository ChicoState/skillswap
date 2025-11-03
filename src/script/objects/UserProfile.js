/* FILE HEADER
 * AUTHOR: Ethan Harris | CREATED: 09/26/2025
 * UPDATED: 11/03/2025 | BY: Ethan Harris | COMMENTS: Added posts data structure + CRUD helpers (compat with handler.js)
 * FILE DESCRIPTION: A basic User Profile object that stores a username, email, bio, and posts
 */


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

        // --- Posts data structure ---
        // Shape matches handler expectations:
        // { id, title, author, skills, desc, contact, createdAt, updatedAt }
        this.posts = [];
        this._postSeq = 1;
    }

    //Getters
    GetUsername() { return this.username; }
    GetEmail() { return this.email; }
    GetBio() { return this.bio; }
    GetPosts() { return [...this.posts]; }
    GetPostById(postId) { return this.posts.find(p => p.id === String(postId)) || null; }

    //Setters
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

    // =======================
    // Posts API (handler-compatible)
    // =======================

    /**
     * AddPost - creates and stores a new post for this profile.
     * Accepts either handler-style fields OR a generic schema and normalizes:
     *  - handler style: { title, author, skills, desc, contact }
     *  - generic: { title, body, tags, contact }
     */
    AddPost(data = {}) {
        const now = new Date().toISOString();

        // Normalize input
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

    /**
     * RemovePost - removes a post by id.
     * @returns {boolean} true if removed
     */
    RemovePost(postId) {
        const idStr = String(postId);
        const idx = this.posts.findIndex(p => p.id === idStr);
        if (idx === -1) return false;
        this.posts.splice(idx, 1);
        return true;
    }

    /**
     * UpdatePost - optional helper to edit fields by id (kept for completeness)
     */
    UpdatePost(postId, changes = {}) {
        const post = this.GetPostById(postId);
        if (!post) return null;

        // Allow both handler-style and generic updates
        const normalized = this.#normalizePostInput(changes, /*forUpdate*/ true);

        if (normalized.title !== undefined) post.title = normalized.title;
        if (normalized.author !== undefined) post.author = normalized.author;
        if (normalized.skills !== undefined) post.skills = normalized.skills;
        if (normalized.desc !== undefined) post.desc = normalized.desc;
        if (normalized.contact !== undefined) post.contact = normalized.contact;

        post.updatedAt = new Date().toISOString();
        return post;
    }

    // -----------------------
    // Private helpers
    // -----------------------
    #normalizePostInput(input = {}, forUpdate = false) {
        // Prefer handler-style keys; fallback to generic:
        // - body -> desc
        // - tags (array) -> skills (comma-separated)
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
}

export default UserProfile;
