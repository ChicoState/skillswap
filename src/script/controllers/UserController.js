/* FILE HEADER
 * AUTHOR: Ethan Harris | CREATED: 10/05/2025
 * UPDATED: 10/29/2025 | COMMENTS: Added password handling to user profile management
 * FILE DESCRIPTION: A controller class for the user/profile.
 */

//TO DO: make a function to store new posts from the User Profile.js post data structure. it will store and remove here(maybe one function for store and remove)

import UserProfile from "../objects/UserProfile.js";

export class UserController {
  constructor() {
    this.user = null;
  }

  createUser(username, email = "", bio = "", password = "") {
    this.user = new UserProfile(username, email, bio, password);
    console.log("User created:", this.user);
    return this.user;
  }

  CreateUser(username, email = "", bio = "", password = "") {
    return this.createUser(username, email, bio, password);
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

  updatePassword(newPassword) {
    this.#ensureUser();
    this.user.SetPassword(newPassword);
    return this.user;
  }

  loadProfile({ username, email, bio, password } = {}) {
    if (!this.user) {
      this.user = new UserProfile(username ?? "", email ?? "", bio ?? "", password ?? "");
      return this.user;
    }
    if (username != null) this.user.SetUsername(username);
    if (email != null) this.user.SetEmail(email);
    if (bio != null) this.user.SetBio(bio);
    if (password != null) this.user.SetPassword(password);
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
      password: this.user.GetPassword(),
    };
  }

  #ensureUser() {
    if (!this.user) throw new Error("No user profile exists. Call createUser() first.");
  }
}

export default UserController;
