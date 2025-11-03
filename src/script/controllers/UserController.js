/* FILE HEADER
 * AUTHOR: Ethan Harris | CREATED: 10/05/2025
 * UPDATED: 11/03/2025 | COMMENTS: Added post store/remove APIs (compat with handler.js)
 * FILE DESCRIPTION: A controller class for the user/profile.
 */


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

  // ------------------------
  // Profile field updates
  // ------------------------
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

  // ------------------------
  // Posts management (handler-compatible)
  // ------------------------

  /**
   * storePost - add a new post for the current profile
   * Accepts handler-style fields: { title, author, skills, desc, contact }
   * or generic: { title, body, tags, contact }
   */
  storePost(postData = {}) {
    this.#ensureUser();
    const post = this.user.AddPost(postData);
    console.log("Post stored:", post);
    return post;
  }

  /**
   * removePost - remove a post by id for the current profile
   * @param {string|number} postId
   * @returns {boolean} true if removed, throws if not found
   */
  removePost(postId) {
    this.#ensureUser();
    const ok = this.user.RemovePost(postId);
    if (!ok) {
      throw new Error(`Post with id "${postId}" not found for user "${this.user.GetUsername()}"`);
    }
    console.log(`Post removed: ${postId}`);
    return ok;
  }

  /**
   * getPosts - convenience getter for handler-like post shape
   * @returns {Array<{id,title,author,skills,desc,contact,createdAt,updatedAt}>}
   */
  getPosts() {
    this.#ensureUser();
    return this.user.GetPosts();
  }

  /**
   * managePost - optional single function for "store" or "remove" behavior
   */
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

  // ------------------------
  // Serialization (keeps posts)
  // ------------------------
  toJSON() {
    this.#ensureUser();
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

  // ------------------------
  // Private
  // ------------------------
  #ensureUser() {
    if (!this.user) throw new Error("No user profile exists. Call createUser() first.");
  }
}

export default UserController;
