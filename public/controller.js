/* FILE HEADER
 * AUTHOR: Harsh Sharma | CREATED: 02/20/2026
 * UPDATED: 02/20/2026 | BY: Harsh Sharma | COMMENTS: Moved landing page UI/data logic into a dedicated controller.
 * UPDATED: 02/20/2026 | BY: Harsh Sharma | COMMENTS: Display new offered/desired skills and tag line per post.
 * UPDATED: 03/17/2026 | BY: Harsh Sharma | COMMENTS: Horizontal carousel layout with infinite scroll batches.
 * FILE DESCRIPTION: Landing page controller that fetches posts, hydrates the UI, and manages horizontal scrolling.
 */

import PostController from "./script/controllers/PostController.js";

export default class LandingPageController {
  constructor(options = {}) {
    this.pollIntervalMs = options.pollIntervalMs ?? 5000;
    this.postController =
      options.postController instanceof PostController
        ? options.postController
        : options.postController || new PostController();

    this.scroller = null;
    this.trackId = options.trackId || "postsTrack";
    this.batchSize = options.batchSize ?? 6;
    this.visibleCount = 0;
    this.filteredCache = [];
    this.selectedCard = null;
    this.activeTags = [];
    this.pollHandle = null;
    this.heroCard = null;
    this.heroDismissed = false;
  }

  async init() {
    await this.hydratePosts();
  }

  setScroller(el) {
    this.scroller = el || null;
  }

  async hydratePosts() {
    try {
      await this.postController.LoadPosts();
    } catch (err) {
      console.error("Failed to load posts", err);
    }
    this.clearSelection();
    this.renderPosts(true);
  }

  async goPrevious() {
    this.scrollCarousel(-1);
  }

  async goNext() {
    this.scrollCarousel(1);
  }

  scrollCarousel(direction = 1) {
    const scroller = this.getScroller();
    if (!scroller) return;
    const delta = (scroller.clientWidth || 360) * 0.9;
    scroller.scrollBy({
      left: delta * (direction >= 0 ? 1 : -1),
      behavior: "smooth",
    });
    this.maybeAppendMore(scroller);
  }

  async maybeAppendMore(scroller) {
    const el = scroller || this.getScroller();
    if (!el) return;
    this.maybeRemoveHero(el);
    const nearEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 140;
    if (!nearEnd) return;
    let fetched = false;
    if (
      this.visibleCount >= this.filteredCache.length &&
      this.postController.HasMore &&
      this.postController.HasMore()
    ) {
      try {
        await this.postController.LoadPosts({
          append: true,
          query: this.postController.GetTitleQuery()
            ? ""
            : this.postController.GetQuery(),
          title: this.postController.GetTitleQuery(),
          limit: this.batchSize,
          offset: this.postController.GetPosts().length,
        });
        this.filteredCache = this.getFilteredPosts();
        fetched = true;
      } catch (err) {
        console.error("Failed to fetch more posts", err);
      }
    }
    const appended = this.appendNextBatch();
    if (appended) {
      // If content is short, keep filling until we are not near the end.
      this.maybeAppendMore(el);
    } else if (fetched) {
      // After fetch, try once more if we still look short.
      this.maybeAppendMore(el);
    }
  }

  async search(term, options = {}) {
    const query = (term ?? "").toString().trim();
    const titleOnly = !!options.titleOnly;
    this.stopPolling();
    try {
      await this.postController.LoadPosts({
        query: titleOnly ? "" : query,
        title: titleOnly ? query : "",
      });
    } catch (err) {
      console.error("Search request failed", err);
    }
    this.clearSelection();
    this.renderPosts(true);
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

  renderPosts(reset = true) {
    const filtered = this.getFilteredPosts();
    this.filteredCache = filtered;
    const hasQuery = (this.postController.GetQuery() || "").trim().length > 0;
    const hasTitle =
      (this.postController.GetTitleQuery() || "").trim().length > 0;
    const hasTags = this.activeTags.length > 0;
    this.heroDismissed = hasQuery || hasTags || hasTitle;
    if (reset) {
      this.visibleCount = Math.min(filtered.length, this.batchSize);
    } else {
      this.visibleCount = Math.min(
        Math.max(this.visibleCount, this.batchSize),
        filtered.length,
      );
    }
    this.renderVisibleCards(reset);
  }

  renderVisibleCards(reset = false) {
    const track = this.getTrack();
    if (!track) return;
    const existingHero = track.querySelector(".hero-card");
    if (existingHero && this.heroDismissed) {
      existingHero.remove();
    }
    if (reset) {
      track.innerHTML = "";
      if (!this.heroDismissed) {
        track.appendChild(this.getHeroCard());
      }
    }
    const needed = Math.min(this.filteredCache.length, this.visibleCount);
    const existingPostCards = track.querySelectorAll(
      ".post-card:not(.hero-card)",
    ).length;
    for (let i = existingPostCards; i < needed; i += 1) {
      const post = this.filteredCache[i];
      track.appendChild(this.buildCard(post, i));
    }
    while (
      track.querySelectorAll(".post-card:not(.hero-card)").length > needed
    ) {
      track.removeChild(track.lastChild);
    }

    const scroller = this.getScroller();
    if (scroller) this.maybeRemoveHero(scroller);
  }

  appendNextBatch() {
    if (this.visibleCount >= this.filteredCache.length) return false;
    this.visibleCount = Math.min(
      this.visibleCount + this.batchSize,
      this.filteredCache.length,
    );
    this.renderVisibleCards(false);
    return true;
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
    if (!card || card.classList.contains("hero-card")) return;
    card.classList.toggle("is-removed", isSelected);
    card.setAttribute("aria-pressed", isSelected ? "true" : "false");
    if (isSelected) {
      card.setAttribute("aria-current", "true");
    } else {
      card.removeAttribute("aria-current");
    }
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
    const description = post.description || post.contact || "";
    const tags = Array.isArray(post.tags)
      ? post.tags.filter((tag) => !!this.normalizeTag(tag))
      : [];
    return {
      title: post.title || "Untitled swap",
      authorLabel,
      authorDisplayName,
      authorUsername,
      skills: skillsSummary || "Skill details unavailable",
      desc: description || "No additional details provided.",
      tags,
    };
  }

  buildCard(post, index) {
    const card = document.createElement("article");
    card.className = "post-card";
    card.tabIndex = 0;
    card.dataset.index = String(index);
    card.setAttribute("role", "button");
    card.setAttribute("aria-pressed", "false");
    const content = this.mapPostToCard(post);
    card.innerHTML = `
      <div class="post-title"></div>
      <p class="post-author">
        <button class="post-author-link" type="button" disabled>
          By SkillSwap member
        </button>
      </p>
      <p class="post-skills"></p>
      <p class="post-desc"></p>
      <div class="post-tags" aria-label="Tags"></div>
    `;
    this.updateCardElement(card, content);
    this.registerCardEvents(card);
    return card;
  }

  updateCardElement(
    card,
    {
      title,
      authorLabel,
      authorUsername,
      authorDisplayName,
      skills,
      desc,
      tags,
    },
  ) {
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
          authorLink.dataset.href = `/account/u/${encodeURIComponent(
            authorUsername,
          )}`;
          authorLink.classList.add("post-author-link--active");
        } else {
          authorLink.dataset.username = "";
          authorLink.disabled = true;
          authorLink.removeAttribute("title");
          authorLink.dataset.href = "";
          authorLink.classList.remove("post-author-link--active");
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

    if (tags !== undefined) {
      const tagWrap = this.safeQuery(".post-tags", card);
      if (tagWrap) {
        tagWrap.innerHTML = "";
        const tagList = Array.isArray(tags)
          ? tags.filter((tag) => !!this.normalizeTag(tag))
          : [];
        if (!tagList.length) {
          const placeholder = document.createElement("span");
          placeholder.className = "tag-chip tag-chip--ghost";
          placeholder.textContent = "No tags yet";
          tagWrap.appendChild(placeholder);
        } else {
          tagList.forEach((tag) => {
            const chip = document.createElement("span");
            chip.className = "tag-chip tag-chip--small";
            chip.textContent = tag;
            tagWrap.appendChild(chip);
          });
        }
      }
    }
  }

  getHeroCard() {
    if (this.heroCard) return this.heroCard;
    const card = document.createElement("article");
    card.className = "post-card hero-card";
    card.setAttribute("role", "button");
    card.tabIndex = 0;
    card.innerHTML = `
      <div class="post-title">Make Yourself Heard!</div>
      <p class="post-author">Become the next featured swapper</p>
      <p class="post-skills">Showcase your best skills and what you're looking for.</p>
      <p class="post-desc">
        Click to set up your profile and create a standout post.
      </p>
      <div class="post-tags hero-tags">
        <span class="tag-chip tag-chip--ghost">Your story starts here</span>
      </div>
    `;
    this.registerCardEvents(card);
    this.heroCard = card;
    return card;
  }

  registerCardEvents(card) {
    card.addEventListener("click", () => {
      if (card.classList.contains("hero-card")) {
        window.location.href = "/account/index.html";
        return;
      }
      this.handleCardSelect(card);
      this.scrollCardIntoView(card);
    });

    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        card.click();
      }
    });

    const authorLink = card.querySelector(".post-author-link");
    if (authorLink) {
      authorLink.addEventListener("click", (event) => {
        event.stopPropagation();
        const href = authorLink.dataset.href;
        if (href) {
          window.location.href = href;
        } else {
          this.navigateToProfile(authorLink.dataset.username);
        }
      });
    }
  }

  scrollCardIntoView(card) {
    const scroller = this.getScroller();
    if (!scroller || !card) return;
    const offset =
      card.offsetLeft - (scroller.clientWidth - card.clientWidth) / 2;
    const target = Math.max(0, offset);
    scroller.scrollTo({ left: target, behavior: "smooth" });
  }

  getActiveTags() {
    return [...this.activeTags];
  }

  addFilterTag(tag) {
    const normalized = this.normalizeTag(tag);
    if (!normalized) return false;
    const alreadySelected = this.activeTags.some(
      (item) => this.normalizeTag(item) === normalized,
    );
    if (alreadySelected) return false;
    this.activeTags.push(tag.trim());
    this.clearSelection();
    this.renderPosts(true);
    return true;
  }

  removeFilterTag(tag) {
    const normalized = this.normalizeTag(tag);
    if (!normalized) return false;
    const next = this.activeTags.filter(
      (item) => this.normalizeTag(item) !== normalized,
    );
    if (next.length === this.activeTags.length) return false;
    this.activeTags = next;
    this.clearSelection();
    this.renderPosts(true);
    return true;
  }

  clearFilterTags() {
    if (!this.activeTags.length) return false;
    this.activeTags = [];
    this.clearSelection();
    this.renderPosts(true);
    return true;
  }

  getFilteredPosts(tagList = this.activeTags) {
    const posts = this.postController.GetPosts();
    const normalizedTags = (tagList || [])
      .map((tag) => this.normalizeTag(tag))
      .filter(Boolean);
    if (!normalizedTags.length) return posts;
    return posts.filter((post) => {
      const postTags = Array.isArray(post.tags)
        ? post.tags.map((tag) => this.normalizeTag(tag)).filter(Boolean)
        : [];
      if (!postTags.length) return false;
      return normalizedTags.every((tag) => postTags.includes(tag));
    });
  }

  normalizeTag(tag) {
    return (tag || "").toString().trim().toLowerCase();
  }

  getTrack() {
    return document.getElementById(this.trackId);
  }

  getScroller() {
    return this.scroller || document.querySelector(".posts-scroll");
  }

  maybeRemoveHero(scroller) {
    if (this.heroDismissed) return;
    const hero = this.heroCard || document.querySelector(".hero-card");
    if (!hero) return;
    const heroRight = hero.offsetLeft + hero.offsetWidth;
    if (scroller.scrollLeft > heroRight) {
      hero.classList.add("hero-card--dismissed");
      hero.setAttribute("aria-hidden", "true");
      hero.style.pointerEvents = "none";
      this.heroDismissed = true;
    }
  }

  safeQuery(selector, parent = document) {
    return parent?.querySelector?.(selector);
  }
}
