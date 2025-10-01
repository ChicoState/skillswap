/* FILE HEADER
 * AUTHOR: Dylan Dorey | CREATED: 09/29/2025
 * UPDATED: 09/29/2025 | BY: Dylan Dorey | COMMENTS: Created Script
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
    }

    //Returns a summary of all post information
    GetPostSummary()
    {
        return `${this.authorName} offers ${this.offeredSkill.name} (${this.offeredSkill.proficiency}) and is looking for ${this.lookingForSkill.name} (${this.lookingForSkill.proficiency}). Available: ${this.availability} at ${this.meetupLocation}. Contact: ${this.contactInfo}`;
    }
}

export default Post;