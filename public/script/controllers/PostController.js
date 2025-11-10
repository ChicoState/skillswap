/* FILE HEADER
 * AUTHOR: Dylan Dorey | CREATED: 10/05/2025
 * UPDATED: 12/11/2025 | BY: Codex | COMMENTS: Wire controller to backend Note API
 * FILE DESCRIPTION: Fetch-backed controller for SkillSwap posts.
 */

import Post from "../objects/Post.js";

const NOTES_ENDPOINT = "/notes";

export class PostController {
  constructor(fetchImpl) {
    const globalFetch =
      typeof fetch === "function" ? fetch.bind(globalThis) : null;
    this.fetch = fetchImpl || globalFetch;
    if (!this.fetch) {
      throw new Error("Fetch API is unavailable in this environment.");
    }

    this.posts = [];
    this.postIndex = 0;
    this.pageSize = 3;
    this.query = "";
  }

  async LoadPosts(options = {}) {
    if (typeof options === "string") options = { query: options };
    const { query, preserveIndex = false } = options;
    const nextQuery =
      query !== undefined ? query : this.query !== undefined ? this.query : "";
    this.query = nextQuery;

    const qs = nextQuery ? `?q=${encodeURIComponent(nextQuery)}` : "";
    const res = await this.fetch(`${NOTES_ENDPOINT}${qs}`, {
      credentials: "include",
    });
    if (!res.ok) {
      throw new Error(`Failed to load posts (${res.status})`);
    }
    const data = await res.json();
    this.posts = Array.isArray(data) ? data.map(Post.fromDto) : [];
    if (preserveIndex) {
      this._clampIndex();
    } else {
      this.postIndex = 0;
    }
    return this.GetPosts();
  }

  async CreatePost(input = {}) {
    const payload = this._normalizePayload(input);
    this._validatePayload(payload);

    const res = await this.fetch(NOTES_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      throw new Error(`Failed to create post (${res.status})`);
    }

    const created = Post.fromDto(await res.json());
    this.posts.unshift(created);
    this.postIndex = 0;
    return created;
  }

  async DeletePost(id) {
    if (!id) throw new Error("DeletePost requires an id.");
    const res = await this.fetch(`${NOTES_ENDPOINT}/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (!res.ok) {
      throw new Error(`Failed to delete post (${res.status})`);
    }

    this.posts = this.posts.filter(
      (post) => post.id !== id && post.id !== String(id),
    );
    this._clampIndex();
    return true;
  }

  GetPosts() {
    return [...this.posts];
  }

  HasPosts() {
    return this.posts.length > 0;
  }

  GetQuery() {
    return this.query || "";
  }

  GetCurrentPosts() {
    if (!this.posts.length) return [];
    this._clampIndex();
    const start = this.postIndex;
    const end = Math.min(start + this.pageSize, this.posts.length);
    return this.posts.slice(start, end);
  }

  GetNextPosts() {
    if (!this.posts.length) return [];
    this.postIndex += this.pageSize;
    if (this.postIndex >= this.posts.length) {
      this.postIndex = 0;
    }
    return this.GetCurrentPosts();
  }

  GetPreviousPosts() {
    if (!this.posts.length) return [];
    this.postIndex -= this.pageSize;
    if (this.postIndex < 0) {
      const remainder = this.posts.length % this.pageSize || this.pageSize;
      this.postIndex = Math.max(this.posts.length - remainder, 0);
    }
    return this.GetCurrentPosts();
  }

  _normalizePayload(input = {}) {
    if (input instanceof Post) return input.toPayload();

    if (typeof input === "string") {
      return {
        title: input,
        author: "",
        skill: "",
        description: "",
        contact: "",
      };
    }

    return {
      title: input.title ?? "",
      author: input.author ?? "",
      skill: input.skill ?? "",
      description: input.description ?? "",
      contact: input.contact ?? "",
    };
  }

  _validatePayload(payload) {
    const required = ["title", "author", "skill", "description", "contact"];
    for (const field of required) {
      if (!payload[field] || !payload[field].toString().trim()) {
        throw new Error(`Field "${field}" is required.`);
      }
    }
  }

  _clampIndex() {
    if (!this.posts.length) {
      this.postIndex = 0;
      return;
    }
    if (this.postIndex >= this.posts.length) {
      this.postIndex = Math.max(this.posts.length - this.pageSize, 0);
    }
    if (this.postIndex < 0) {
      const remainder = this.posts.length % this.pageSize || this.pageSize;
      this.postIndex = Math.max(this.posts.length - remainder, 0);
    }
  }
}

export default PostController;
