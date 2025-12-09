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
    this.activeDifficulty = null;
    this.pollHandle = null;
    this.heroCard = null;
    this.heroDismissed = false;
    this.loadingMore = null;
    this.prefetchThreshold =
      options.prefetchThreshold ?? Math.max(this.batchSize * 5, 30);
    this.prefetchAmount = options.prefetchAmount ?? this.batchSize * 4;
    this.nearEndPadding = options.nearEndPadding ?? 320;
    this.sentinel = null;
    this.sentinelObserver = null;
  }

  async init() {
    await this.hydratePosts();
  }

  setScroller(el) {
    this.scroller = el || null;
    this.setupSentinelObserver();
  }

  async hydratePosts() {
    try {
      await this.postController.LoadPosts({
        difficulty: this.activeDifficulty || "",
        tags: this.activeTags
          .map((tag) => this.normalizeTag(tag))
          .filter(Boolean),
      });
    } catch (err) {
      console.error("Failed to load posts", err);
    }
    this.clearSelection();
    this.renderPosts(true);
    this.prefetchUpcoming();
  }

  async loadMorePosts(limitOverride) {
    if (this.loadingMore) return this.loadingMore;
    const hasMore =
      this.postController.HasMore && this.postController.HasMore();
    if (!hasMore) return false;
    const controllerLimit =
      Number(this.postController.limit) ||
      this.batchSize ||
      this.prefetchAmount;
    const limit =
      limitOverride ??
      Math.max(this.prefetchAmount, this.batchSize, controllerLimit);
    const offset = this.postController.GetPosts().length;
    const query = this.postController.GetTitleQuery()
      ? ""
      : this.postController.GetQuery();
    const title = this.postController.GetTitleQuery();
    const tags = this.activeTags
      .map((tag) => this.normalizeTag(tag))
      .filter(Boolean);
    const previousCount = this.postController.GetPosts().length;
    const loadPromise = (async () => {
      try {
        await this.postController.LoadPosts({
          append: true,
          query,
          title,
          difficulty: this.activeDifficulty || "",
          tags,
          limit,
          offset,
        });
        this.filteredCache = this.getFilteredPosts();
        return this.postController.GetPosts().length > previousCount;
      } catch (err) {
        console.error("Failed to fetch more posts", err);
        return false;
      } finally {
        this.loadingMore = null;
      }
    })();
    this.loadingMore = loadPromise;
    return loadPromise;
  }

  async prefetchUpcoming(force = false) {
    if (this.loadingMore) return this.loadingMore;
    const remaining = this.filteredCache.length - this.visibleCount;
    const shouldPrefetch =
      force ||
      remaining <= this.prefetchThreshold ||
      this.filteredCache.length === 0;
    if (!shouldPrefetch) return false;
    return this.loadMorePosts();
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
    const track = this.getTrack();
    const nearEndBuffer = Math.max(
      this.nearEndPadding,
      Math.floor(el.clientWidth * 2),
      1200,
    );
    const getContentWidth = () => {
      if (!track) return el.scrollWidth;
      const lastCard = track.querySelector(".post-card:last-of-type");
      if (!lastCard) return el.scrollWidth;
      return lastCard.offsetLeft + lastCard.offsetWidth;
    };
    const isNearEnd = () =>
      el.scrollLeft + el.clientWidth >= getContentWidth() - nearEndBuffer;
    const hasLowReserve = () =>
      this.filteredCache.length - this.visibleCount <= this.prefetchThreshold;

    // Keep a stable number of posts ahead of the viewport.
    while (
      this.visibleCount < this.filteredCache.length &&
      (isNearEnd() || hasLowReserve())
    ) {
      this.appendNextBatch();
    }

    if (!hasLowReserve()) return;

    const fetched = await this.prefetchUpcoming(true);
    if (!fetched) return;

    while (
      this.visibleCount < this.filteredCache.length &&
      (isNearEnd() || hasLowReserve())
    ) {
      this.appendNextBatch();
    }
    this.fillViewport(el);
  }

  async search(term, options = {}) {
    const query = (term ?? "").toString().trim();
    const titleOnly = !!options.titleOnly;
    this.stopPolling();
    try {
      await this.postController.LoadPosts({
        query: titleOnly ? "" : query,
        title: titleOnly ? query : "",
        difficulty: this.activeDifficulty || "",
        tags: this.activeTags
          .map((tag) => this.normalizeTag(tag))
          .filter(Boolean),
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
    const hasDifficulty = !!this.activeDifficulty;
    this.heroDismissed = hasQuery || hasTags || hasTitle || hasDifficulty;
    const scroller = this.getScroller();
    const approxCardWidth = 332; // card width + gap padding
    const viewportTarget = scroller?.clientWidth
      ? Math.ceil((scroller.clientWidth * 1.6) / approxCardWidth)
      : this.batchSize * 2;
    const desiredVisible = Math.max(this.batchSize, viewportTarget);
    if (reset) {
      this.visibleCount = Math.min(filtered.length, desiredVisible);
    } else {
      this.visibleCount = Math.min(
        Math.max(this.visibleCount, desiredVisible),
        filtered.length,
      );
    }
    this.renderVisibleCards(reset);
    this.fillViewport(scroller);
    this.prefetchUpcoming();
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
    this.ensureSentinel(track);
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

  fillViewport(scroller = this.getScroller()) {
    if (!scroller) return;
    let safety = 0;
    while (
      scroller.scrollWidth <= scroller.clientWidth * 1.2 &&
      this.visibleCount < this.filteredCache.length &&
      safety < 10
    ) {
      this.appendNextBatch();
      safety += 1;
    }
  }

  ensureSentinel(track = this.getTrack()) {
    if (!track) return;
    if (!this.sentinel) {
      const sentinel = document.createElement("div");
      sentinel.className = "post-track-sentinel";
      sentinel.setAttribute("aria-hidden", "true");
      sentinel.style.minWidth = "1px";
      sentinel.style.minHeight = "1px";
      sentinel.style.flex = "0 0 1px";
      this.sentinel = sentinel;
    }
    if (!track.contains(this.sentinel)) {
      track.appendChild(this.sentinel);
    } else if (track.lastChild !== this.sentinel) {
      track.appendChild(this.sentinel);
    }
    this.setupSentinelObserver();
  }

  setupSentinelObserver() {
    const scroller = this.getScroller();
    if (!scroller || !this.sentinel) return;
    if (this.sentinelObserver) {
      this.sentinelObserver.disconnect();
    }
    this.sentinelObserver = new IntersectionObserver(
      (entries) => {
        const hit = entries.some((entry) => entry.isIntersecting);
        if (hit) {
          this.maybeAppendMore(scroller);
        }
      },
      {
        root: scroller,
        rootMargin: "180% 0px",
        threshold: 0,
      },
    );
    this.sentinelObserver.observe(this.sentinel);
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
    const difficulty =
      this.normalizeDifficulty(post.difficulty) || "intermediate";
    const difficultyLabel =
      difficulty === "beginner"
        ? "Beginner"
        : difficulty === "hard"
          ? "Hard"
          : "Intermediate";
    return {
      title: post.title || "Untitled swap",
      authorLabel,
      authorDisplayName,
      authorUsername,
      skills: skillsSummary || "Skill details unavailable",
      desc: description || "No additional details provided.",
      tags,
      difficulty,
      difficultyLabel,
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
      difficulty,
      difficultyLabel,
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

    if (tags !== undefined || difficulty !== undefined) {
      const tagWrap = this.safeQuery(".post-tags", card);
      if (tagWrap) {
        tagWrap.innerHTML = "";
        const tagList = Array.isArray(tags)
          ? tags.filter((tag) => !!this.normalizeTag(tag))
          : [];
        if (difficultyLabel) {
          const levelChip = document.createElement("span");
          levelChip.className = "tag-chip tag-chip--level";
          levelChip.textContent = difficultyLabel;
          tagWrap.appendChild(levelChip);
        }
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

  getActiveDifficulty() {
    return this.activeDifficulty;
  }

  async addFilterTag(tag) {
    const normalized = this.normalizeTag(tag);
    if (!normalized) return false;
    const alreadySelected = this.activeTags.some(
      (item) => this.normalizeTag(item) === normalized,
    );
    if (alreadySelected) return false;
    this.activeTags.push(tag.trim());
    await this.refreshPostsForFilters();
    return true;
  }

  async removeFilterTag(tag) {
    const normalized = this.normalizeTag(tag);
    if (!normalized) return false;
    const next = this.activeTags.filter(
      (item) => this.normalizeTag(item) !== normalized,
    );
    if (next.length === this.activeTags.length) return false;
    this.activeTags = next;
    await this.refreshPostsForFilters();
    return true;
  }

  async clearFilterTags() {
    if (!this.activeTags.length) return false;
    this.activeTags = [];
    await this.refreshPostsForFilters();
    return true;
  }

  async setDifficultyFilter(level) {
    const normalized = this.normalizeDifficulty(level);
    if (!normalized) {
      return this.clearDifficultyFilter();
    }
    if (this.activeDifficulty === normalized) return false;
    this.activeDifficulty = normalized;
    await this.refreshPostsForFilters();
    return true;
  }

  async clearDifficultyFilter() {
    if (!this.activeDifficulty) return false;
    this.activeDifficulty = null;
    await this.refreshPostsForFilters();
    return true;
  }

  getFilteredPosts(tagList = this.activeTags) {
    const posts = this.postController.GetPosts();
    const normalizedTags = (tagList || [])
      .map((tag) => this.normalizeTag(tag))
      .filter(Boolean);
    const normalizedDifficulty = this.activeDifficulty
      ? this.normalizeDifficulty(this.activeDifficulty)
      : null;
    return posts.filter((post) => {
      const postTags = Array.isArray(post.tags)
        ? post.tags.map((tag) => this.normalizeTag(tag)).filter(Boolean)
        : [];
      const tagsMatch = !normalizedTags.length
        ? true
        : postTags.length &&
          normalizedTags.every((tag) => postTags.includes(tag));
      if (!tagsMatch) return false;

      if (!normalizedDifficulty) return true;
      const postDifficulty = this.normalizeDifficulty(post.difficulty);
      if (!postDifficulty && normalizedDifficulty === "intermediate")
        return true;
      return postDifficulty === normalizedDifficulty;
    });
  }

  normalizeTag(tag) {
    return (tag || "").toString().trim().toLowerCase();
  }

  normalizeDifficulty(level) {
    const raw = (level || "").toString().trim().toLowerCase();
    if (["beginner", "intermediate", "hard"].includes(raw)) return raw;
    if (["easy"].includes(raw)) return "beginner";
    if (["adv", "advanced", "expert", "pro"].includes(raw)) return "hard";
    return raw ? "intermediate" : "";
  }

  async refreshPostsForFilters() {
    this.clearSelection();
    try {
      await this.postController.LoadPosts({
        query: this.postController.GetTitleQuery()
          ? ""
          : this.postController.GetQuery(),
        title: this.postController.GetTitleQuery(),
        difficulty: this.activeDifficulty || "",
        tags: this.activeTags
          .map((tag) => this.normalizeTag(tag))
          .filter(Boolean),
      });
    } catch (err) {
      console.error("Failed to refresh posts for filters", err);
    }
    this.renderPosts(true);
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
