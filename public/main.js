/* FILE HEADER
 * AUTHOR: Dylan Dorey | CREATED: 10/05/2025
 * UPDATED: 10/05/2025 | BY: Dylan Dorey | COMMENTS: Created Script
 * FILE DESCRIPTION: Main class that controls and interacts with HTML and event listeners
 */

import UserController from "./controllers/UserController.js";
import PostController from "./controllers/PostController.js";

//controllers
const _userController = new UserController();
const _postController = new PostController();

//HTML Document elements/references
const usernameInput = document.getElementById("usernameInput");
const userDisplay = document.getElementById("userDisplay");
const skillSwappedDisplay = document.getElementById("skillSwappedDisplay");
const postList = document.getElementById("postList");
const createUserBtn = document.getElementById("createUserBtn");
const createPostBtn = document.getElementById("createPostBtn");

//create user button
createUserBtn.addEventListener("click", function ()
{
    const name = usernameInput.value.trim();

    //simple error check
    if (name === "") 
    {
        userDisplay.textContent = "Please enter a name!";
        return;
    }

    //create a new user and display welcome message
    const user = _userController.CreateUser(name);
    userDisplay.textContent = `Welcome, ${user.name}!`;
});

//create post button
createPostBtn.addEventListener("click", async function ()
{
    const title = prompt("Enter the title of your post: ");
    if(!title || !title.trim()) return; // error 
    try {
        await _postController.CreatePost(title.trim());
        await _postController.LoadPosts();
        RenderPosts();
    } catch(e) {
        console.error(e);
        skillSwappedDisplay.textContent = "Error creating post.";
    }
});

//Renders random posts from the post controller
function RenderPosts()
{
    postList.innerHTML = "";
    const posts = _postController.GetPosts();

    posts.forEach((post, index) => 
    {
        //add a new element for each post and edit its HTML to list the current post's summary
        const div = document.createElement("div");
        div.classList.add("post");
        div.innerHTML = `<p>${post.GetPostSummary()}</p>`;
        postList.appendChild(div);

        //swap skill button on the post
        document.getElementById(`swapBtn-${index}`).addEventListener("click", function ()
        {
            //if post not swapped yet, set to swapped and update rendered posts
            if(!post.swapped)
            {
                post.swapped = !post.swapped;
                skillSwappedDisplay.textContent = "Skill swapped successfully."
                RenderPosts();
            }
            else //otherwise display skill already swapped and update rendered posts
            {
                skillSwappedDisplay.textContent = "Skill already swapped."
                RenderPosts();
            }
        });
    });
}

// load from server, then render
(async function Init() {
    try {
        await _postController.LoadPosts();
        RenderPosts();
    } catch(e) {
        console.error(e);
    }
})();