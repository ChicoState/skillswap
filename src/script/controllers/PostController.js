/* FILE HEADER
 * AUTHOR: Dylan Dorey | CREATED: 10/05/2025
 * UPDATED: 10/09/2025 | BY: Dylan Dorey | COMMENTS: Added next and previous functionality
 * FILE DESCRIPTION: A controller class for posts, so predefined posts can be made.
 */

import Post from "../objects/Post.js";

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
            new Post("Dylan", "Langdon Engineering Center", "C++ tutoring", "Database setup for a website", "Tuesday mornings and afternoons", "NA"),
            new Post("Joshua", "Kendal Hall", "UI/UX Tutoring", "CSS help", "Thursday-Friday", "NA")
        ];
        this.postIndex = 0;
        this.pageSize = 3;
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

    //removes a post at a desired index
    RemovePost(index)
    {
        this.posts[index] = null;
        this.posts[index].swapped = true;
    }

    //Getter for posts array
    GetPosts() 
    {
        return this.posts;
    }

    //fetches the current 3 posts
    GetCurrentPosts() 
    {
        const start = this.postIndex;
        const end = start + this.pageSize;
        return this.posts.slice(start, end);
    }

    //iterates through the posts list forward by 3
    GetNextPosts()
    {
        this.postIndex += this.pageSize;

        if (this.postIndex >= this.posts.length) 
        {
            this.postIndex = 0;
        }
    }

    //iterates through the posts list backward by 3
    GetPreviousPosts()
    {
        this.postIndex -= this.pageSize;

        if (this.postIndex < 0) 
        {
            this.postIndex = this.posts.length - this.pageSize;
        }
    }
}

export default PostController;