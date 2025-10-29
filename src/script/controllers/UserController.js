/* FILE HEADER
 * AUTHOR: Ethan Harris | CREATED: 10/05/2025
 * UPDATED: 10/08/2025 | COMMENTS: Add profile-block management (username, email, bio)
 * FILE DESCRIPTION: A controller class for the user/profile.
 */

//TO DO: make a function to store new posts from the User Profile.js post data structure. it will store and remove here(maybe one function for store and remove)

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

  toJSON() {
    this.#ensureUser();
    return {
      username: this.user.GetUsername(),
      email: this.user.GetEmail(),
      bio: this.user.GetBio(),
    };
  }

  #ensureUser() {
    if (!this.user) throw new Error("No user profile exists. Call createUser() first.");
  }
}

export default UserController;
