/* FILE HEADER
 * AUTHOR: Dylan Dorey | CREATED: 10/27/2025
 * UPDATED: 10/27/2025 | BY: Dylan Dorey | COMMENTS: Created Script
 * FILE DESCRIPTION: Login Controller that handles entry page logic
 */

import UserController from "./UserController.js";

//controllers
const _userController = new UserController();

//HTML Document elements/references
const usernameInput = document.getElementById("usernameInput");
const passwordInput = document.getElementById("passwordInput");
const loginBtn = document.getElementById("loginBtn");

const loginStatusDisplay = document.getElementById("loginStatusDisplay");

const createUserBtn = document.getElementById("createUserBtn");

//login button
loginBtn.addEventListener("click", function ()
{
    const name = usernameInput.value;
    const password = passwordInput.value;

    //simple error check
    if(name === "" && password === "")
    {
        loginStatusDisplay.textContent = "Please enter a valid username and password";
        return;
    }
    else if (name === "") 
    {
        loginStatusDisplay.textContent = "Please enter a valid username";
        return;
    }
    else if(password === "")
    {
        loginStatusDisplay.textContent = "Please enter a valid password";
        return;
    }
    
    //contact database and validate username and password:


    usernameInput.value = "";
    passwordInput.value = "";

    //navigate to main page
});

createUserBtn.addEventListener("click", function ()
{
    const name = usernameInput.value;
    const password = passwordInput.value;

    //simple error check
    if(name === "" && password === "")
    {
        loginStatusDisplay.textContent = "Please enter a valid username and password";
        return;
    }
    else if (name === "") 
    {
        loginStatusDisplay.textContent = "Please enter a valid username";
        return;
    }
    else if(password === "")
    {
        loginStatusDisplay.textContent = "Please enter a valid password";
        return;
    }

    //contact database and validate user doesnt already exist
    
    _userController.CreateUser(name, null, null);

    //contact database and add username and password:


    usernameInput.value = "";
    passwordInput.value = "";
});
