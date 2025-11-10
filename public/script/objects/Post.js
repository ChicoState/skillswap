/* FILE HEADER
 * AUTHOR: Dylan Dorey | CREATED: 09/29/2025
 * UPDATED: 10/05/2025 | BY: Dylan Dorey | COMMENTS: Added swapped flag
 * FILE DESCRIPTION: A basic Post object that stores an author name, meetup location, offered skill, desired skill, availability, and contact info
 */

import Skill from "./Skill.js";

class Post 
{
    //Post constructor with an author, meetup location, offered skill, desiredSkill, availability, and contact info
    constructor(authorName, meetupLocation, offeredSkill, lookingForSkill, availability, contactInfo) 
    {
        this.authorName = authorName;
        this.meetupLocation = meetupLocation;
        this.offeredSkill = offeredSkill;
        this.lookingForSkill = lookingForSkill;
        this.availability = availability;
        this.contactInfo = contactInfo;
        this.swapped.swapped = false;
        this.tags = tags.map(tag => tag.toLowerCase());
        this.isHelpOnly = isHelpOnly;     //if they have nothing to offer type shi
        this.difficulty = difficulty;
    }

    //Returns a summary of all post information
    GetPostSummary() {
        let summary = `${this.poster} @ ${this.location} — `;
        summary += this.isHelpOnly ? `(Help Needed Only)` : `${this.offered} ↔ ${this.desired}`;
        summary += `\nTags: ${this.tags.join(", ")}`;
        return summary;
    }
    GetPostTitle()
    {
        return this.offeredSkill.name;
    }

    GetPostAuthor()
    {
        return this.authorName;
    }

    GetPostDesiredAndOffered()
    {
        return this.lookingForSkill.name + this.offeredSkill.name;
    }

    GetMeetupLocation()
    {
        return this.meetupLocation;
    }
    GetSkillWeight() {
        return this.difficulty;
    }
}

export default Post;