/* FILE HEADER
 * AUTHOR: Erik Flores-Siemsen| CREATED: 10/20/2025
 * UPDATED: 10/09/2025 | BY: Erik Flores-Siemsen | COMMENTS: Added tag management system with predefined and user-defined tags.
 * FILE DESCRIPTION: Handles tag creation, validation, and lookup to ensure consistency across users.
 */

export class TagController {
    constructor() {
        this.predefinedTags = [
            "coding", "webdev", "gardening", "cleaning", "cooking",
            "tutoring", "repair", "art", "design", "language"
        ];
        this.customTags = [];
    }

    // Normalize: lowercase, remove special characters
    Normalize(tag) {
        return tag.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
    }

    // Add a user-defined tag if valid and not duplicate
    AddCustomTag(tag) {
        const cleanTag = this.Normalize(tag);
        if (!cleanTag) return null;
        if (!this.predefinedTags.includes(cleanTag) && !this.customTags.includes(cleanTag)) {
            this.customTags.push(cleanTag);
            console.log(`Added new tag: ${cleanTag}`);
        }
        return cleanTag;
    }

    // Get all tags (predefined + user-created)
    GetAllTags() {
        return [...this.predefinedTags, ...this.customTags];
    }

    // Check if a tag exists
    TagExists(tag) {
        const cleanTag = this.Normalize(tag);
        return this.GetAllTags().includes(cleanTag);
    }
}
