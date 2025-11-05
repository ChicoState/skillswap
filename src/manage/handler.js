console.log('manage page handler.js loaded');

function q(s, p = document) {
  return p.querySelector(s);
}

const overlay = q('#loginOverlay');
const err = q('#loginError');
const loginBtn = q('#loginBtn');
const signupLink = q('#signupLink');

let loggedIn = false;
let registeredUsers = {
  local: 'local'
};

//backend hooks
async function login(u, p) {
  return registeredUsers[u] === p;
}

async function signup(u, p) {
  if (registeredUsers[u]) {
    err.textContent = 'Username already exists.';
    return false;
  }
  registeredUsers[u] = p;
  return true;
}

async function fetchPosts() {
  return [
    { id: '1', title: 'Guitar Lessons for Coding Help', author: 'Harsh' }
  ];
}

async function createPost(p) {
  console.log('createPost', p);
}

async function deletePost(id) {
  console.log('deletePost', id);
}

//UI rendering
function addPost(p) {
  const list = q('#managePostsList');
  const row = document.createElement('div');
  row.className = 'post-row';
  row.innerHTML = `
    <div>
      <strong>${p.title}</strong><br>
      <small>By ${p.author || 'Unknown'}</small><br>
      <small>Wants: ${p.desiredSkill || '—'} | Offers: ${p.offeredSkill || '—'}</small>
    </div>
    <button class="danger-btn" data-id="${p.id}">Delete</button>
  `;
  row.querySelector('button').addEventListener('click', async () => {
    await deletePost(p.id);
    row.remove();
  });
  list.prepend(row);
}

function renderPosts(arr) {
  q('#managePostsList').innerHTML = '';
  arr.forEach(addPost);
}

//login setup
function setupLogin() {
  loginBtn.addEventListener('click', async () => {
    const u = q('#loginUser').value.trim();
    const p = q('#loginPass').value.trim();
    if (await login(u, p)) {
      loggedIn = true;
      overlay.style.display = 'none';
      renderPosts(await fetchPosts());
    } else {
      err.textContent = 'Invalid credentials.';
    }
  });

  //press enter to log in
  q('#loginPass').addEventListener('keydown', e => {
    if (e.key === 'Enter') loginBtn.click();
  });

  //switch to sign-up
  signupLink.addEventListener('click', async e => {
    e.preventDefault();
    const u = q('#loginUser').value.trim();
    const p = q('#loginPass').value.trim();
    if (!u || !p) {
      err.textContent = 'Enter a username and password to sign up.';
      return;
    }
    if (await signup(u, p)) {
      err.textContent = 'Account created! You can now log in.';
    }
  });
}

//post creation
function setupCreate() {
  q('#createPostBtn').addEventListener('click', async () => {
    if (!loggedIn) {
      overlay.style.display = 'flex';
      err.textContent = 'Please log in first.';
      return;
    }

    const post = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      title: q('#postTitle').value.trim(),
      author: q('#postAuthor').value.trim(),
      desiredSkill: q('#postDesired').value.trim(),
      offeredSkill: q('#postOffered').value.trim(),
      contact: q('#postContact').value.trim(),
    };

    const st = q('#createStatus');

    if (!post.title) {
      st.textContent = 'Title required.';
      return;
    }

    await createPost(post);
    addPost(post);
    st.textContent = 'Post created successfully!';
    
    ['#postTitle', '#postAuthor', '#postDesired', '#postOffered', '#postContact']
      .forEach(s => {
        const el = q(s);
        if (el) el.value = '';
      });
  });
}

//init
function init() {
  setupLogin();
  setupCreate();
  //show login first if not logged in
  overlay.style.display = 'flex';
}

if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', init);
else
  init();