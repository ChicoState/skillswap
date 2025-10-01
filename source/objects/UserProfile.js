/* FILE HEADER
 * AUTHOR: Dylan Dorey | CREATED: 09/26/2025
 * UPDATED: 09/26/2025 | BY: Dylan Dorey | COMMENTS: Created Script
 * FILE DESCRIPTION: A basic User Profile object that stores a username, email, and bio
 */

class UserProfile
{
    //UserProfile constructor with username, email, and bio
    constructor(_username, _email, _bio)
    {
        this.username = _username;
        this.email = _email;
        this.bio = _bio;
    }

    //Getters
    GetUsername()
    {
        return this.username;
    }

    GetEmail()
    {
        return this.email;
    }

    GetBio()
    {
        return this.bio;
    }

    //Setters
    SetUsername(newUsername)
    {
        this.username = newUsername;
    }

    SetEmail(newEmail)
    {
        rthis.email = newEmail;
    }

    SetBio(newBio)
    {
        this.bio = newBio;
    }
}

export default UserProfile;