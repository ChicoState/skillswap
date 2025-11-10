/* FILE HEADER
 * AUTHOR: Dylan Dorey | CREATED: 10/05/2025
 * UPDATED: 10/05/2025 | BY: Dylan Dorey | COMMENTS: Created Script
 * FILE DESCRIPTION: A controller class for posts, so predefined posts can be made.
 */

// PostController.js
import Post from "./objects/Post.js";

export default class PostController {
  constructor() {
    this.posts = [];
    this.API_URL = window.location.origin.includes("localhost")
        ? "http://localhost:3000"
        : "https://skillswap-z6o6.onrender.com"; // render url goes here
  }

  async LoadPosts() {
    const res = await fetch(`${this.API_URL}/notes`);
    const data = await res.json();
    this.posts = data.map((n) => new Post(n.title, "", "", "", "", "")); // adapt mapping later
    return this.posts;
  }

  async CreatePost(title) {
    const res = await fetch(`${this.API_URL}/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title })
    }); // how to handle error ?
    if (!res.ok) throw new Error("Failed to create post");
    const newNote = await res.json();
        // keep local cache in sync immediately
    const newPost = new Post(newNote.title, "", "", "", "", "");
    this.posts.unshift(newPost);
    return newPost;
  }

  GetPosts() {
    return this.posts;
  }
}
