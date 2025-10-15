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
    }

    //Returns a summary of all post information
    // GetPostSummary()
    // {
    //     return `${this.authorName} offers ${this.offeredSkill.name} (${this.offeredSkill.proficiency}) and is looking for ${this.lookingForSkill.name} (${this.lookingForSkill.proficiency}). Available: ${this.availability} at ${this.meetupLocation}. Contact: ${this.contactInfo}`;
    // }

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
}

export default Post;