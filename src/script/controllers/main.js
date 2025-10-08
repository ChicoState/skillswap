/* FILE HEADER
 * AUTHOR: Dylan Dorey | CREATED: 10/05/2025
 * UPDATED: 10/05/2025 | BY: Dylan Dorey | COMMENTS: Created Script
 * FILE DESCRIPTION: Main class that controls and interacts with HTML and event listeners
 */

import UserController from "./UserController.js";
import PostController from "./PostController.js";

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
const nextBtn = document.getElementById("nextBtn");
const previoustBtn = document.getElementById("previousBtn");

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
createPostBtn.addEventListener("click", function ()
{
    //initialize the posts array in post controller, then render posts from that array
    const newPost = _postController.AddRandomPost();
    RenderPosts();
});

//next button
nextBtn.addEventListener("click", function ()
{
    _postController.GetNextPosts();
    RenderPosts();
});

//previous button
previousBtn.addEventListener("click", function ()
{
    _postController.GetPreviousPosts();
    RenderPosts();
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

        div.innerHTML = `<h1>${post.GetPostTitle()}</h1>`;
        div.innerHTML = `<h2>${post.GetPostAuthor()}</h2>`;
        div.innerHTML = `<h3>${post.GetDesiredAndOffered()}</h3>`;
        div.innerHTML = `<p>${post.GetMeetupLocation()}</p>`;
        postList.appendChild(div);

        //swap skill button on the post
        document.getElementById(`swapBtn-${index}`).addEventListener("click", function ()
        {
            //if post not swapped yet, set to swapped and update rendered posts
            if(!post.swapped)
            {
                post.swapped = !post.swapped;
                skillSwappedDisplay.textContent = "Skill swapped successfully!"
                posts.RemovePost(posts.indexOf(post));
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
