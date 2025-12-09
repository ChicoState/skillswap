class Post {
  constructor({
    id = null,
    title = "",
    offeredSkills = "",
    desiredSkills = "",
    description = "",
    tags = [],
    ownerId = "",
    authorUsername = "",
    authorDisplayName = "",
    createdAt = Date.now(),
    difficulty = "intermediate",
  } = {}) {
    this.id = id ?? null;
    this.title = title;
    this.offeredSkills = offeredSkills;
    this.desiredSkills = desiredSkills;
    this.description = description;
    this.tags = Array.isArray(tags) ? tags : [];
    this.ownerId = ownerId || "";
    this.authorUsername = authorUsername;
    this.authorDisplayName = authorDisplayName || authorUsername;
    this.createdAt = createdAt ? new Date(createdAt) : new Date();
    this.difficulty = Post.normalizeDifficulty(difficulty);
  }

  static fromDto(dto = {}) {
    const parsedSkill = (dto.skill || "")
      .toString()
      .split("↔")
      .map((p) => p.trim());
    const offeredFallback = dto.offeredSkills ?? parsedSkill[0] ?? "";
    const desiredFallback = dto.desiredSkills ?? parsedSkill[1] ?? "";
    const descriptionFallback = dto.description || dto.contact || "";
    return new Post({
      id: dto._id ?? dto.id ?? null,
      title: dto.title ?? "",
      offeredSkills: offeredFallback,
      desiredSkills: desiredFallback,
      description: descriptionFallback,
      tags: dto.tags ?? [],
      ownerId: dto.ownerId ?? "",
      authorUsername: dto.authorUsername ?? "",
      authorDisplayName: dto.authorDisplayName ?? dto.authorUsername ?? "",
      createdAt: dto.createdAt,
      difficulty: Post.normalizeDifficulty(dto.difficulty),
    });
  }

  toPayload() {
    return {
      title: this.title,
      description: this.description,
      offeredSkills: this.offeredSkills,
      desiredSkills: this.desiredSkills,
      tags: this.tags,
      difficulty: this.difficulty,
    };
  }

  static normalizeDifficulty(value) {
    const raw = (value ?? "").toString().trim().toLowerCase();
    if (["beginner", "intermediate", "hard"].includes(raw)) return raw;
    if (["easy"].includes(raw)) return "beginner";
    if (["adv", "advanced", "expert", "pro"].includes(raw)) return "hard";
    return "intermediate";
  }

  GetPostSummary() {
    const title =
      this.title || this.offeredSkills || this.desiredSkills || "Skill Swap";
    const desc = this.description ? ` — ${this.description}` : "";
    return `${this.authorDisplayName || "SkillSwap member"}: ${title}${desc}`;
  }

  GetPostTitle() {
    return this.title || this.offeredSkills || this.desiredSkills || "";
  }

  GetPostAuthor() {
    return this.authorDisplayName || "";
  }

  GetPostDesiredAndOffered() {
    const offers = this.offeredSkills || "";
    const wants = this.desiredSkills || "";
    return [offers, wants].filter(Boolean).join(" ↔ ");
  }

  GetMeetupLocation() {
    return this.description || "";
  }

  GetSkillWeight() {
    return 0;
  }
}

export default Post;
