// handler.js — central event handler
// Provides: updatePost(id, { title, author, skills, desc, contact })
// Wires UI handlers safely after DOM is ready.

console.log('handler.js loaded');

function safeQuery(selector, parent = document) {
    return parent.querySelector(selector);
}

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
        alert('Previous button clicked');
    });

    if (nextBtn) nextBtn.addEventListener('click', function () {
        updatePost("post1", { title:"New Post WOW", author: "Skill Swap", skills: "Wireframe UI Design for JS Help", desc: "I need helping making a JS app, Down to meet at the park at 5pm on wednesday", contact: "exampleNew@gmail.com"})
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

