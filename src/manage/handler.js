console.log('manage page handler.js loaded');

function q(s,p=document){return p.querySelector(s);}

const overlay=q('#loginOverlay');
const err=q('#loginError');
const loginBtn=q('#loginBtn');
const signupLink=q('#signupLink');

// modify these functions to hook up with database/backend
async function login(u,p){return u==='local'&&p==='local';}
async function fetchPosts(){return[{id:'1',title:'Sample Skill Swap',author:'Harsh'}];}
async function createPost(p){console.log('createPost',p);}
async function deletePost(id){console.log('deletePost',id);}

function addPost(p){
  const list=q('#managePostsList');
  const row=document.createElement('div');
  row.className='post-row';
  row.innerHTML=`<div><strong>${p.title}</strong><br><small>${p.author||''}</small></div><button class="danger-btn" data-id="${p.id}">Delete</button>`;
  row.querySelector('button').addEventListener('click',async()=>{await deletePost(p.id);row.remove();});
  list.prepend(row);
}

function renderPosts(arr){q('#managePostsList').innerHTML='';arr.forEach(addPost);}

function setupLogin(){
  loginBtn.addEventListener('click',async()=>{
    const u=q('#loginUser').value.trim();
    const p=q('#loginPass').value.trim();
    if(await login(u,p)){
      overlay.style.display='none';
      renderPosts(await fetchPosts());
    }else{
      err.textContent='Invalid credentials.';
    }
  });
  q('#loginPass').addEventListener('keydown',e=>{if(e.key==='Enter')loginBtn.click();});
  signupLink.addEventListener('click',e=>{e.preventDefault();console.log('signup link clicked');});
}

function setupCreate(){
  q('#createPostBtn').addEventListener('click',async()=>{
    const post={
      id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),
      title:q('#postTitle').value.trim(),
      author:q('#postAuthor').value.trim()
    };
    const st=q('#createStatus');
    if(!post.title){st.textContent='Title required.';return;}
    await createPost(post);
    addPost(post);
    st.textContent='Post created (local).';
    ['#postTitle','#postAuthor','#postDesired','#postOffered','#postContact'].forEach(s=>{const el=q(s);if(el)el.value='';});
  });
}

function init(){setupLogin();setupCreate();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
