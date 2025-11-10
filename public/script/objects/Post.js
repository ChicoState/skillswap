/* FILE HEADER
 * AUTHOR: Dylan Dorey | CREATED: 09/29/2025
 * UPDATED: 12/11/2025 | BY: Codex | COMMENTS: Normalize Post for API-backed data
 * FILE DESCRIPTION: A Post domain object that mirrors the backend Note schema.
 */

class Post {
  constructor({
    id = null,
    title = "",
    author = "",
    skill = "",
    description = "",
    contact = "",
    createdAt = Date.now(),
  } = {}) {
    this.id = id ?? null;
    this.title = title;
    this.author = author;
    this.skill = skill;
    this.description = description;
    this.contact = contact;
    this.createdAt = createdAt ? new Date(createdAt) : new Date();
  }

  static fromDto(dto = {}) {
    return new Post({
      id: dto._id ?? dto.id ?? null,
      title: dto.title ?? "",
      author: dto.author ?? "",
      skill: dto.skill ?? "",
      description: dto.description ?? "",
      contact: dto.contact ?? "",
      createdAt: dto.createdAt,
    });
  }

  toPayload() {
    return {
      title: this.title,
      author: this.author,
      skill: this.skill,
      description: this.description,
      contact: this.contact,
    };
  }

  // Legacy helpers (used by older UI scripts)
  GetPostSummary() {
    const title = this.title || this.skill || "Skill Swap";
    const desc = this.description ? ` — ${this.description}` : "";
    return `${this.author || "Anonymous"}: ${title}${desc}`;
  }

  GetPostTitle() {
    return this.title || this.skill || "";
  }

  GetPostAuthor() {
    return this.author || "";
  }

  GetPostDesiredAndOffered() {
    return this.skill || "";
  }

  GetMeetupLocation() {
    return this.description || "";
  }

  GetSkillWeight() {
    return 0;
  }
}

export default Post;
