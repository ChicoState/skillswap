/* FILE HEADER
 * AUTHOR: Harsh Sharma | CREATED: 02/20/2026
 * UPDATED: 02/20/2026 | BY: Harsh Sharma | COMMENTS: Moved landing page UI/data logic into a dedicated controller.
 * UPDATED: 02/20/2026 | BY: Harsh Sharma | COMMENTS: Display new offered/desired skills and tag line per post.
 * FILE DESCRIPTION: Landing page controller that fetches posts, hydrates the UI, and manages pagination state.
 */

import PostController from "./script/controllers/PostController.js";

export default class LandingPageController {
  constructor(options = {}) {
    this.cardIds = options.cardIds || ["post1", "post2", "post3"];
    this.pollIntervalMs = options.pollIntervalMs ?? 5000;
    this.postController =
      options.postController instanceof PostController
        ? options.postController
        : options.postController || new PostController();

    this.selectedCard = null;
    this.pollHandle = null;
  }

  async init() {
    await this.hydratePosts();
  }

  async hydratePosts() {
    try {
      await this.postController.LoadPosts();
    } catch (err) {
      console.error("Failed to load posts", err);
    }
    this.clearSelection();
    this.renderPosts();
    this.ensureInventory(this.postController.pageSize);
  }

  async goPrevious() {
    if (!this.postController.HasPosts()) return;
    try {
      await this.postController.LoadPosts({ preserveIndex: true });
    } catch (err) {
      console.error("Refresh before previous failed", err);
    }
    this.postController.GetPreviousPosts();
    this.clearSelection();
    this.renderPosts();
    this.ensureInventory(
      this.postController.postIndex + this.postController.pageSize,
    );
  }

  async goNext() {
    const hadPosts = this.postController.HasPosts();
    try {
      await this.postController.LoadPosts({
        preserveIndex: hadPosts,
      });
    } catch (err) {
      console.error("Refresh before next failed", err);
    }
    if (!this.postController.HasPosts()) {
      this.renderPosts();
      this.ensureInventory(this.postController.pageSize);
      return;
    }
    if (hadPosts) {
      this.postController.GetNextPosts();
    }
    this.clearSelection();
    this.renderPosts();
    this.ensureInventory(
      this.postController.postIndex + this.postController.pageSize,
    );
  }

  async search(term) {
    const query = (term ?? "").toString().trim();
    this.stopPolling();
    try {
      await this.postController.LoadPosts({ query });
    } catch (err) {
      console.error("Search request failed", err);
    }
    this.clearSelection();
    this.renderPosts();
    this.ensureInventory(this.postController.pageSize);
  }

  handleCardSelect(card) {
    if (this.selectedCard && this.selectedCard !== card) {
      this.setCardSelection(this.selectedCard, false);
    }
    this.setCardSelection(card, true);
    this.selectedCard = card;
  }

  navigateToProfile(username) {
    if (!username) return;
    window.location.href = `/account/u/${encodeURIComponent(username)}`;
  }

  renderPosts() {
    const posts = this.postController.GetCurrentPosts();
    this.cardIds.forEach((id, idx) => {
      const card = document.getElementById(id);
      if (!card) return;

      const post = posts[idx];
      if (post) {
        card.style.visibility = "visible";
        this.setCardSelection(card, false);
        this.updateCard(id, this.mapPostToCard(post));
      } else {
        card.style.visibility = "hidden";
        this.setCardSelection(card, false);
      }
    });
  }

  ensureInventory(requiredCount) {
    if (this.postController.GetPosts().length >= requiredCount) {
      this.stopPolling();
      return;
    }
    if (this.pollHandle) return;
    this.pollHandle = setInterval(async () => {
      const before = this.postController.GetPosts().length;
      try {
        await this.postController.LoadPosts({ preserveIndex: true });
      } catch (err) {
        console.error("Polling refresh failed", err);
        return;
      }
      this.renderPosts();
      if (this.postController.GetPosts().length >= requiredCount) {
        this.stopPolling();
      } else if (this.postController.GetPosts().length <= before) {
        // keep polling; nothing new yet
      }
    }, this.pollIntervalMs);
  }

  stopPolling() {
    if (this.pollHandle) {
      clearInterval(this.pollHandle);
      this.pollHandle = null;
    }
  }

  clearSelection() {
    if (this.selectedCard) {
      this.setCardSelection(this.selectedCard, false);
      this.selectedCard = null;
    }
  }

  setCardSelection(card, isSelected) {
    if (!card) return;
    card.classList.toggle("is-removed", isSelected);
    card.setAttribute("aria-pressed", isSelected ? "true" : "false");
    card.setAttribute("aria-disabled", isSelected ? "true" : "false");
  }

  mapPostToCard(post) {
    const authorDisplayName = post.authorDisplayName || "";
    const authorUsername = post.authorUsername || "";
    const authorLabel = authorDisplayName
      ? `By ${authorDisplayName}`
      : "By SkillSwap member";
    const skillString = post.skill || "";
    const splitSkill = skillString
      ? skillString.split("↔").map((p) => p.trim())
      : [];
    const offered = post.offeredSkills || splitSkill[0] || "";
    const desired = post.desiredSkills || splitSkill[1] || "";
    const skillsSummary = [
      offered ? `Offers: ${offered}` : "",
      desired ? `Wants: ${desired}` : "",
    ]
      .filter(Boolean)
      .join(" • ");
    const tagLine =
      Array.isArray(post.tags) && post.tags.length
        ? `Tags: ${post.tags.join(", ")}`
        : "";
    const description = post.description || post.contact || "";
    const combinedDesc = [description, tagLine]
      .filter((item) => !!item)
      .join(" • ");
    return {
      title: post.title || "Untitled swap",
      authorLabel,
      authorDisplayName,
      authorUsername,
      skills: skillsSummary || "Skill details unavailable",
      desc: combinedDesc || "No additional details provided.",
    };
  }

  updateCard(
    id,
    {
      title,
      authorLabel,
      authorUsername,
      authorDisplayName,
      skills,
      desc,
    } = {},
  ) {
    const card = document.getElementById(id);
    if (!card) return false;

    if (title !== undefined) {
      const t = this.safeQuery(".post-title", card);
      if (t) t.textContent = title;
    }

    if (authorLabel !== undefined || authorUsername !== undefined) {
      const authorLink = this.safeQuery(".post-author-link", card);
      if (authorLink) {
        const label =
          authorLabel ||
          (authorDisplayName
            ? `By ${authorDisplayName}`
            : "By SkillSwap member");
        authorLink.textContent = label;
        if (authorUsername) {
          authorLink.dataset.username = authorUsername;
          authorLink.disabled = false;
          authorLink.title = `View ${authorDisplayName || authorUsername}`;
        } else {
          authorLink.dataset.username = "";
          authorLink.disabled = true;
          authorLink.removeAttribute("title");
        }
      }
    }

    if (skills !== undefined) {
      const s = this.safeQuery(".post-skills", card);
      if (s) s.textContent = skills;
    }

    if (desc !== undefined) {
      const d = this.safeQuery(".post-desc", card);
      if (d) d.textContent = desc;
    }

    return true;
  }

  safeQuery(selector, parent = document) {
    return parent?.querySelector?.(selector);
  }
}
