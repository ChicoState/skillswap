/* FILE HEADER
 * AUTHOR: Dylan Dorey | CREATED: 10/05/2025
 * UPDATED: 10/09/2025 | BY: Dylan Dorey | COMMENTS: Added next and previous button functionality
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
const previousBtn = document.getElementById("previousBtn");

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

//renders random posts from the post controller at desired indexes
function RenderPosts()
{
    postList.innerHTML = "";
    const posts = _postController.GetCurrentPosts();

    posts.forEach((post, index) => 
    {
        const div = document.createElement("div");
        div.classList.add("post");

        //build the inner HTML
        div.innerHTML = `<h1>${post.GetPostTitle()}</h1> <h2>${post.GetPostAuthor()}</h2> <h3>${post.GetDesiredAndOffered()}</h3> <p>${post.GetMeetupLocation()}</p> <button id="swapBtn-${index}" class="swap-btn">Swap Skill</button>`;

        postList.appendChild(div);

        //add swap button behavior
        const swapBtn = div.querySelector(`#swapBtn-${index}`);
        swapBtn.addEventListener("click", function ()
        {
            if (!post.swapped)
            {
                post.swapped = true;
                skillSwappedDisplay.textContent = "Skill swapped successfully!";

                //remove the post from the controller’s list
                _postController.RemovePost(post);

                RenderPosts();
            }
            else
            {
                skillSwappedDisplay.textContent = "Skill already swapped.";
            }
        });
    });
}
