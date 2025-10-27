
/* FILE HEADER
 * AUTHOR: Harsh SHarma | CREATED: 10/05/2025
 * UPDATED: 10/22/2025 | BY: Harsh Sharma 
 * FILE DESCRIPTION: handler.js — central event handler for skill swap page
 */

// import UserController from "./controllers/UserController.js";
// import PostController from "./controllers/PostController.js";

console.log('main page handler.js loaded');

// //controllers
// const _userController = new UserController();
// const _postController = new PostController();

function safeQuery(selector, parent = document) {
    return parent.querySelector(selector);
}

function getPosts(currentOffset){
  return [{ title:"New Post WOW", author: "Skill Swap", skills: "Wireframe UI Design for JS Help", desc: "I need helping making a JS app, Down to meet at the park at 5pm on wednesday", contact: "exampleNew@gmail.com"},{ title:"New Post WOW", author: "Skill Swap", skills: "Wireframe UI Design for JS Help", desc: "I need helping making a JS app, Down to meet at the park at 5pm on wednesday", contact: "exampleNew@gmail.com"},{ title:"New Post WOW", author: "Skill Swap", skills: "Wireframe UI Design for JS Help", desc: "I need helping making a JS app, Down to meet at the park at 5pm on wednesday", contact: "exampleNew@gmail.com"}]
}

let currentOffset = 0;
function updatePost(id, { title, author, skills, desc, contact } = {}) {
    const card = document.getElementById(id);
    if (!card) return false;

    if (title !== undefined) {
        const t = safeQuery('.post-title', card);
        if (t) t.textContent = title;
    }

    if (author !== undefined) {
        const a = safeQuery('.post-author', card);
        if (a) a.textContent = author;
    }

    if (skills !== undefined) {
        const s = safeQuery('.post-skills', card);
        if (s) s.textContent = skills;
    }

    if (desc !== undefined) {
        const d = safeQuery('.post-desc', card);
        if (d) d.textContent = desc;
    }

    if (contact !== undefined) {
        card.dataset.contact = contact;
    }

    return true;
}

function setupHandlers() {
    const contactBox = document.getElementById('contactBox');
    let currentlyDisabled = null;

    const prevBtn = document.getElementById('prev');
    const nextBtn = document.getElementById('next');

    if (prevBtn) prevBtn.addEventListener('click', function () {
        if (currentOffset >= 3) {
          currentOffset -= 3;
          contactBox.value = '';
          let posts = getPosts(currentOffset);
          updatePost("post1", posts[0]);
          updatePost("post2", posts[1]);
          updatePost("post3", posts[2]);
        }
    });

    if (nextBtn) nextBtn.addEventListener('click', function () {
        currentOffset += 3;
        document.getElementById('post1').style.visibility = 'visible';
        document.getElementById('post2').style.visibility = 'visible';
        document.getElementById('post3').style.visibility = 'visible';
        contactBox.value = '';
        currentOffset += 3;
        let posts = getPosts(currentOffset);
        if (posts.length == 1) {
            updatePost("post1", posts[0]);
            document.getElementById('post2').style.visibility = 'hidden';
            document.getElementById('post3').style.visibility = 'hidden';
        }
        else if (posts.length == 2) {
            updatePost("post1", posts[0]);
            updatePost("post2", posts[1]);
            document.getElementById('post2').style.visibility = 'visible';
            document.getElementById('post3').style.visibility = 'hidden';
        }
        else if (posts.length >= 3) {
            updatePost("post1", posts[0]);
            updatePost("post2", posts[1]);
            updatePost("post3", posts[2]);
            document.getElementById('post2').style.visibility = 'visible';
            document.getElementById('post3').style.visibility = 'visible';
        }
        else if (posts.length == 0) {
            currentOffset -= 3;
            return;
        }
        currentlyDisabled.classList.remove('is-removed');
        currentlyDisabled.disabled = false;
    });

    document.querySelectorAll('.post-card').forEach(btn => {
        btn.addEventListener('click', () => {
            if (currentlyDisabled && currentlyDisabled !== btn) {
                currentlyDisabled.classList.remove('is-removed');
                currentlyDisabled.disabled = false;
            }
            btn.classList.add('is-removed');
            btn.disabled = true;
            currentlyDisabled = btn;

            if (contactBox) contactBox.value = btn.dataset.contact || '';
        });
    });

    const search = document.getElementById('search');
    if (search) {
        search.addEventListener('input', (e) => {
            const q = e.target.value.trim().toLowerCase();
            document.querySelectorAll('.post-card').forEach(card => {
                const text = card.innerText.toLowerCase();
                card.style.display = text.includes(q) ? '' : 'none';
            });
        });
    }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', setupHandlers);
} else {
  setupHandlers();
}
