/* FILE HEADER
 * AUTHOR: Dylan Dorey | CREATED: 09/29/2025
 * UPDATED: 09/29/2025 | BY: Dylan Dorey | COMMENTS: Created Script
 * FILE DESCRIPTION: A basic Skill object that stores a name, proficiency level, and tags associated with the skill
 */

import Proficiency from "./Proficiency.js";

class Skill 
{
    //Skill constructor with skill name, proficiency enumeration, and tags
    constructor(_name, _proficiency, _tags = []) 
    {
        this.name = _name;
        this.proficiency = _proficiency;
        this.tags = _tags;
    }

    //Getters
    GetName()
    {
        return this.name;
    }

    GetProficiency()
    {
        return this.proficiency;
    }

    GetTags()
    {
        return this.tags;
    }

    //Setters
    SetName(newName)
    {
        this.name = newName;
    }

    SetProficiency(newProficiency)
    {
        this.proficiency = newProficiency;
    }

    SetTags(newTags)
    {
        this.tags = newTags;
    }
}

export default Skill;