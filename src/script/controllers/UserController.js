/* FILE HEADER
 * AUTHOR: Ethan Harris | CREATED: 10/05/2025
 * UPDATED: 11/03/2025 | COMMENTS: Added post store/remove + password helpers (set/verify) without changing handler
 * FILE DESCRIPTION: A controller class for the user/profile.
 */

//TO DO (DONE): make a function to store new posts from the User Profile.js post data structure.
// It will store and remove here (one function each).

import UserProfile from "../objects/UserProfile.js";

export class UserController {
  constructor() {
    this.user = null;
  }

  createUser(username, email = "", bio = "") {
    this.user = new UserProfile(username, email, bio);
    console.log("User created:", this.user);
    return this.user;
  }

  CreateUser(username, email = "", bio = "") {
    return this.createUser(username, email, bio);
  }

  // ---------- Password helpers (async) ----------
  /**
   * Set the user's password (salted SHA-256). Does not change createUser signature.
   * @param {string} raw
   * @returns {Promise<boolean>}
   */
  async setPassword(raw) {
    this.#ensureUser();
    return this.user.SetPassword(raw);
  }

  /**
   * Verify a password against the user's stored salted hash.
   * @param {string} raw
   * @returns {Promise<boolean>}
   */
  async verifyPassword(raw) {
    this.#ensureUser();
    return this.user.VerifyPassword(raw);
  }

  /**
   * Change a password (verify old, then set new).
   * @returns {Promise<boolean>}
   */
  async changePassword(oldRaw, newRaw) {
    this.#ensureUser();
    return this.user.ChangePassword(oldRaw, newRaw);
  }

  clearPassword() {
    this.#ensureUser();
    this.user.ClearPassword();
  }

  hasPassword() {
    this.#ensureUser();
    return this.user.HasPassword();
  }

  // ---------- Profile field updates ----------
  updateUsername(newUsername) {
    this.#ensureUser();
    this.user.SetUsername(newUsername);
    return this.user;
  }

  updateEmail(newEmail) {
    this.#ensureUser();
    this.user.SetEmail(newEmail);
    return this.user;
  }

  updateBio(newBio) {
    this.#ensureUser();
    this.user.SetBio(newBio);
    return this.user;
  }

  loadProfile({ username, email, bio } = {}) {
    if (!this.user) {
      this.user = new UserProfile(username ?? "", email ?? "", bio ?? "");
      return this.user;
    }
    if (username != null) this.user.SetUsername(username);
    if (email != null) this.user.SetEmail(email);
    if (bio != null) this.user.SetBio(bio);
    return this.user;
  }

  getProfile() {
    return this.user;
  }

  // ---------- Posts management ----------
  storePost(postData = {}) {
    this.#ensureUser();
    const post = this.user.AddPost(postData);
    console.log("Post stored:", post);
    return post;
  }

  removePost(postId) {
    this.#ensureUser();
    const ok = this.user.RemovePost(postId);
    if (!ok) {
      throw new Error(`Post with id "${postId}" not found for user "${this.user.GetUsername()}"`);
    }
    console.log(`Post removed: ${postId}`);
    return ok;
  }

  getPosts() {
    this.#ensureUser();
    return this.user.GetPosts();
  }

  managePost(action, payload = {}) {
    this.#ensureUser();
    if (action === "store") return this.storePost(payload);
    if (action === "remove") {
      const { id } = payload;
      if (id == null) throw new Error("remove requires payload.id");
      return this.removePost(id);
    }
    throw new Error(`Unknown action "${action}". Use "store" or "remove".`);
  }

  // ---------- Serialization ----------
  toJSON() {
    this.#ensureUser();
    // NOTE: password is deliberately excluded
    const posts = this.user.GetPosts().map(p => ({
      id: p.id,
      title: p.title,
      author: p.author,
      skills: p.skills,
      desc: p.desc,
      contact: p.contact,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt
    }));

    return {
      username: this.user.GetUsername(),
      email: this.user.GetEmail(),
      bio: this.user.GetBio(),
      posts
    };
  }

  // ---------- Private ----------
  #ensureUser() {
    if (!this.user) throw new Error("No user profile exists. Call createUser() first.");
  }
}

export default UserController;
