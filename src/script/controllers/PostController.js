/* FILE HEADER
 * AUTHOR: Dylan Dorey | CREATED: 10/05/2025
 * UPDATED: 10/05/2025 | BY: Dylan Dorey | COMMENTS: Created Script
 * FILE DESCRIPTION: A controller class for posts, so predefined posts can be made.
 */

import Post from "./objects/Post.js";

export class PostController 
{
    //post controller constructor with an array of posts and array of predefined posts
    constructor() 
    {
        this.posts = [];
        this.predefinedPosts = 
        [
            new Post("Jake", "O'Connell Center", "Database Creation", "HTML help", "Monday, Wednesday", "NA"),
            new Post("Harsh", "Meriam Library", "HTML lessons", "Making a website with C++", "Friday afternoons", "NA"),
            new Post("Ethan", "Yolo Hall", "YML file setup", "Softmax Probability help", "Wednesday mornings", "NA"),
            new Post("Erik", "BMU", "Git flow", "Setting up a figma website", "Monday-Wednesday mornings", "NA"),
            new Post("Dylan", "Langdon Engineering Center", "C++ tutoring", "Database setup for a website", "Tuesday mornings and afternoons", "NA")
            //TO DO : ADD ONE MORE POST
        ];
        this.postIndex = 0;
    }

    //Selects and adds a random predefined post to the posts array
    AddRandomPost() 
    {
        //select a random predefined post and add it to the posts array
        const randomIndex = Math.floor(Math.random() * this.predefinedPosts.length);
        const randomPost = this.predefinedPosts[randomIndex];
        this.posts.push(randomPost);
        console.log("Added post:", randomPost);
        return randomPost;
    }

    RemovePost(index)
    {
        this.posts[index] = null;
    }

    //Getter for posts array
    GetPosts() 
    {
        return this.posts;
    }

    GetNextPosts()
    {
        this.postIndex += 3;  
    }

    GetPreviousPosts()
    {
        this.postIndex -= 3;
    }
}