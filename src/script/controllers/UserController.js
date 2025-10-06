/* FILE HEADER
 * AUTHOR: Ethan Harris | CREATED: 10/05/2025
 * UPDATED: 10/05/2025 | BY: Ethan Harris | COMMENTS: Created Script
 * FILE DESCRIPTION: A controller class for the user, so a user with a unique name can be made.
 */

import UserProfile from "./objects/UserProfile.js";

export class UserController 
{
    //user controller constructor
    constructor() 
    {
        this.user = null;
    }

    //creates a new user with a unique name
    CreateUser(name)
    {
        this.user = new UserProfile(name);
        console.log("User created:", this.user);
        return this.user;
    }
}