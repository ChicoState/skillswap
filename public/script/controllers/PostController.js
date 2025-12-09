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
    this.pageSize = 12;
    this.limit = 24;
    this.offset = 0;
    this.hasMore = true;
    this.query = "";
    this.titleQuery = "";
    this.difficulty = "";
    this.tags = [];
  }

  // Load posts from the API, optionally keeping the current pagination index.
  async LoadPosts(options = {}) {
    if (typeof options === "string") options = { query: options };
    const {
      query,
      preserveIndex = false,
      append = false,
      offset,
      limit,
      title,
      difficulty,
      tags,
    } = options;
    const nextQuery =
      query !== undefined ? query : this.query !== undefined ? this.query : "";
    const nextTitle =
      title !== undefined
        ? title
        : this.titleQuery !== undefined
          ? this.titleQuery
          : "";
    const nextDifficulty =
      difficulty !== undefined
        ? difficulty
        : this.difficulty !== undefined
          ? this.difficulty
          : "";
    const nextTags =
      tags !== undefined
        ? Array.isArray(tags)
          ? tags
          : typeof tags === "string"
            ? tags
                .split(/[,|\n]/g)
                .map((t) => t.trim())
                .filter(Boolean)
            : []
        : this.tags || [];
    this.query = nextQuery;
    this.titleQuery = nextTitle;
    this.difficulty = nextDifficulty;
    this.tags = nextTags;

    const nextLimit = limit ?? this.limit ?? this.pageSize;
    const offsetValue = append ? (offset ?? this.posts.length) : (offset ?? 0);
    const qsParts = [];
    if (nextQuery) qsParts.push(`q=${encodeURIComponent(nextQuery)}`);
    if (nextTitle) qsParts.push(`title=${encodeURIComponent(nextTitle)}`);
    if (nextDifficulty)
      qsParts.push(`difficulty=${encodeURIComponent(nextDifficulty)}`);
    const normalizedTags = Array.isArray(nextTags)
      ? nextTags.map((tag) => (tag ?? "").toString().trim()).filter(Boolean)
      : [];
    if (normalizedTags.length) {
      qsParts.push(`tags=${encodeURIComponent(normalizedTags.join(","))}`);
    }
    if (nextLimit) qsParts.push(`limit=${encodeURIComponent(nextLimit)}`);
    if (offsetValue) qsParts.push(`offset=${encodeURIComponent(offsetValue)}`);
    const qs = qsParts.length ? `?${qsParts.join("&")}` : "";
    const res = await this.fetch(`${NOTES_ENDPOINT}${qs}`, {
      credentials: "include",
    });
    if (!res.ok) {
      throw new Error(`Failed to load posts (${res.status})`);
    }
    const data = await res.json();
    const fetched = Array.isArray(data) ? data.map(Post.fromDto) : [];
    if (append) {
      this.posts = this.posts.concat(fetched);
    } else {
      this.posts = fetched;
      this.postIndex = 0;
    }
    this.offset = offsetValue + fetched.length;
    this.hasMore = fetched.length >= nextLimit;
    this.limit = nextLimit;
    if (preserveIndex) this._clampIndex();
    else this.postIndex = 0;
    return this.GetPosts();
  }

  // Create a new post via the API and optimistically prepend it locally.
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

  // Delete a post remotely and drop it from the local cache.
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

  // Convenience getters consumed by the UI.
  GetPosts() {
    return [...this.posts];
  }

  HasPosts() {
    return this.posts.length > 0;
  }

  HasMore() {
    return !!this.hasMore;
  }

  GetQuery() {
    return this.query || "";
  }

  GetTitleQuery() {
    return this.titleQuery || "";
  }

  GetDifficulty() {
    return this.difficulty || "";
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

  // Accept different call sites (Post instance, string, plain object).
  _normalizePayload(input = {}) {
    if (input instanceof Post) return input.toPayload();

    if (typeof input === "string") {
      return {
        title: input,
        offeredSkills: "",
        desiredSkills: "",
        description: "",
        tags: [],
      };
    }

    return {
      title: input.title ?? "",
      offeredSkills: input.offeredSkills ?? "",
      desiredSkills: input.desiredSkills ?? "",
      description: input.description ?? "",
      tags: Array.isArray(input.tags)
        ? input.tags
        : input.tags
          ? [input.tags]
          : [],
      difficulty: input.difficulty ?? "",
    };
  }

  // All backend fields are required, so enforce that before the request.
  _validatePayload(payload) {
    const required = ["title", "offeredSkills", "desiredSkills", "description"];
    for (const field of required) {
      if (!payload[field] && payload[field] !== 0) continue;
      const val = payload[field].toString().trim();
      if (!val) throw new Error(`Field "${field}" is required.`);
    }
  }

  // Keep postIndex bounded so slicing stays predictable.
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
