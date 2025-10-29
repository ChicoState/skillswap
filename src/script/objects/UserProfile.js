/* FILE HEADER
 * AUTHOR: Ethan Harris | CREATED: 09/26/2025
 * UPDATED: 09/26/2025 | BY: Ethan Harris | COMMENTS: Created Script
 * FILE DESCRIPTION: A basic User Profile object that stores a username, email, and bio
 */

//TO DO: create a data structure that stores posts made by this user profile (below UserProfile class)


class UserProfile
{
    //UserProfile constructor with username, email, and bio
    constructor(_username, _email, _bio)
    {
        this.username = _username;
        this.email = _email;
        this.bio = _bio;
        this.tokens = 5;        //starting credits?
        this.reputation = 0;     //grows as they swap more, differentiate from tokens
        this.activeSwaps = 0;    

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
        this.email = newEmail;
    }

    SetBio(newBio)
    {
        this.bio = newBio;
    }
    AddTokens(amount) {
        this.tokens += amount;
    }
    
    SpendToken() {
        if (this.tokens > 0) this.tokens--;
        else console.warn(`${this.username} has no tokens left.`);
    }
    
    IncreaseReputation(amount = 1) {
        this.reputation += amount;
        console.log(`${this.username}'s reputation increased to ${this.reputation}`);
    }
    
    CanOpenNewSwap() {
        const maxSwaps = Math.floor(this.reputation / 2) + 3; // e.g., starts with 3 swaps, +1 every 2 rep
        return this.activeSwaps < maxSwaps;
    }
    
}

export default UserProfile;