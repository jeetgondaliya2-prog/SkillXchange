'use strict';
const API = {
  addUser:    'add_user.php',
  getUsers:   'get_users.php',
  matchUsers: 'match_users.php'
};

const registerForm   = document.getElementById('registerForm');
const submitBtn      = document.getElementById('submitBtn');
const usersGrid      = document.getElementById('usersGrid');
const searchInput    = document.getElementById('searchInput');
const statTotal      = document.getElementById('statTotal');
const matchesSection = document.getElementById('matchesSection');
const matchesContent = document.getElementById('matchesContent');
const matchesSubtitle= document.getElementById('matchesSubtitle');
const toastContainer = document.getElementById('toastContainer');
const matchModal     = document.getElementById('matchModal');
const modalBody      = document.getElementById('modalBody');
const modalCloseBtn  = document.getElementById('modalCloseBtn');


const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #7c3aed, #3b82f6)',
  'linear-gradient(135deg, #059669, #0ea5e9)',
  'linear-gradient(135deg, #dc2626, #f59e0b)',
  'linear-gradient(135deg, #7c3aed, #ec4899)',
  'linear-gradient(135deg, #0891b2, #10b981)',
  'linear-gradient(135deg, #d97706, #ef4444)',
  'linear-gradient(135deg, #6d28d9, #2563eb)',
  'linear-gradient(135deg, #0f766e, #7c3aed)',
];

/**
 * Returns a gradient based on the user's name (consistent per name)
 * @param {string} name
 */
function getAvatarGradient(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}

/**
 * Returns initials from a name (up to 2 characters)
 * @param {string} name
 */
function getInitials(name) {
  return name.trim().split(' ')
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

/**
 * Shows a toast notification
 * @param {string} message  - Message text
 * @param {'success'|'error'|'info'} type - Toast type
 * @param {number} duration - Auto-dismiss duration (ms)
 */
function showToast(message, type = 'info', duration = 4000) {
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'alert');
  toast.innerHTML = `
    <span class="toast-icon" aria-hidden="true">${icons[type]}</span>
    <span class="toast-msg">${message}</span>
  `;

  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
    setTimeout(() => toast.remove(), 400); 
  }, duration);
}

function openModal(html) {
  modalBody.innerHTML = html;
  matchModal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  matchModal.classList.remove('open');
  document.body.style.overflow = '';
  modalBody.innerHTML = '';
}
modalCloseBtn.addEventListener('click', closeModal);
matchModal.addEventListener('click', (e) => {
  if (e.target === matchModal) closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && matchModal.classList.contains('open')) closeModal();
});

registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const name       = document.getElementById('inputName').value.trim();
  const email      = document.getElementById('inputEmail').value.trim();
  const skill_have = document.getElementById('inputSkillHave').value.trim();
  const skill_want = document.getElementById('inputSkillWant').value.trim();

  if (!name || !email || !skill_have || !skill_want) {
    showToast('Please fill in all fields before submitting.', 'error');
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    showToast('Please enter a valid email address.', 'error');
    return;
  }

  submitBtn.classList.add('loading');
  submitBtn.disabled = true;

  try {
    const response = await fetch(API.addUser, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, skill_have, skill_want })
    });

    const data = await response.json();

    if (data.success) {
      showToast(`Welcome, ${name}! You have successfully joined SkillXchange. 🎉`, 'success', 5000);
      registerForm.reset(); 
      loadUsers();          
    } else {
      showToast(data.message || 'Registration failed. Please try again.', 'error');
    }
  } catch (err) {
    console.error('Registration error:', err);
    showToast('Network Connection Error! . Please try again.', 'error');
  } finally {
    // ── Restore Button ────────────────────────────────────
    submitBtn.classList.remove('loading');
    submitBtn.disabled = false;
  }
});
/**
 * Fetches users from get_users.php and renders them.
 * @param {string} search - Optional search keyword to filter by skill
 */
async function loadUsers(search = '') {
  showSkeletons(6);

  try {
   
    const url = search
      ? `${API.getUsers}?search=${encodeURIComponent(search)}`
      : API.getUsers;

    const response = await fetch(url);
    const data     = await response.json();

    if (!data.success) {
      showUsersError('Failed to load users. Please refresh the page.');
      return;
    }

    statTotal.textContent = data.count;

    renderUsers(data.users, search);

  } catch (err) {
    console.error('Load users error:', err);
    showUsersError('Not connect to the server. Make sure XAMPP is running.');
  }
}

/**
 * Renders an array of users as cards in the grid.
 * @param {Array} users
 * @param {string} searchTerm - Used to highlight matched text
 */
function renderUsers(users, searchTerm = '') {
  usersGrid.innerHTML = '';
  usersGrid.classList.add('stagger');

  if (users.length === 0) {
    usersGrid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <span class="empty-state-icon">🔍</span>
        <h3>${searchTerm ? 'No results found' : 'No members yet'}</h3>
        <p>${searchTerm
          ? `No users found with skill matching "<strong>${escapeHtml(searchTerm)}</strong>"`
          : 'Be the first to join! Fill out the form above.'
        }</p>
      </div>
    `;
    return;
  }

  users.forEach(user => {
    const card = createUserCard(user, searchTerm);
    usersGrid.appendChild(card);
  });
}

/**
 * Creates a single user card DOM element.
 * @param {Object} user
 * @param {string} searchTerm
 * @returns {HTMLElement}
 */
function createUserCard(user, searchTerm = '') {
  const card = document.createElement('div');
  card.className = 'glass-card user-card';
  card.setAttribute('role', 'listitem');
  card.setAttribute('aria-label', `User profile: ${user.name}`);
  card.dataset.userId = user.id;

  const gradient = getAvatarGradient(user.name);
  const initials = getInitials(user.name);

  // Highlight search term in skills
  const haveDisplay = searchTerm
    ? highlight(user.skill_have, searchTerm)
    : escapeHtml(user.skill_have);
  const wantDisplay = searchTerm
    ? highlight(user.skill_want, searchTerm)
    : escapeHtml(user.skill_want);

  card.innerHTML = `
    <div class="card-header">
      <div class="avatar" style="background: ${gradient};" aria-hidden="true">
        ${initials}
      </div>
      <div>
        <div class="card-name">${escapeHtml(user.name)}</div>
        <div class="card-email">${escapeHtml(user.email)}</div>
      </div>
    </div>

    <div class="skill-tags">
      <div class="skill-row">
        <span class="skill-label have">Teaches</span>
        <span class="skill-value">${haveDisplay}</span>
      </div>
      <div class="skill-row">
        <span class="skill-label want">Wants</span>
        <span class="skill-value">${wantDisplay}</span>
      </div>
    </div>

    <div class="card-actions">
      <button
        class="btn btn-secondary btn-sm"
        onclick="findMatches(${user.id}, '${escapeHtml(user.name)}')"
        aria-label="Find skill matches for ${escapeHtml(user.name)}"
      >
         Find Matches
      </button>
    </div>
  `;

  return card;
}

function showSkeletons(count = 6) {
  usersGrid.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const sk = document.createElement('div');
    sk.className = 'skeleton';
    sk.style.height = '180px';
    sk.style.borderRadius = '20px';
    usersGrid.appendChild(sk);
  }
}

function showUsersError(msg) {
  usersGrid.innerHTML = `
    <div class="empty-state" style="grid-column:1/-1;">
      <span class="empty-state-icon">⚠️</span>
      <h3>Something went wrong</h3>
      <p>${escapeHtml(msg)}</p>
    </div>
  `;
}

let searchDebounce = null;

searchInput.addEventListener('input', () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    const keyword = searchInput.value.trim();
    loadUsers(keyword);

    matchesSection.classList.add('hidden');
  }, 350);
});


/**
 * Fetches and displays skill matches for a given user in a modal.
 * @param {number} userId
 * @param {string} userName
 */
async function findMatches(userId, userName) {
  openModal(`<div class="empty-state"><span class="empty-state-icon">⏳</span><h3>Finding matches…</h3></div>`);

  try {
    const response = await fetch(`${API.matchUsers}?user_id=${userId}`);
    const data     = await response.json();

    if (!data.success) {
      openModal(`<div class="empty-state"><span class="empty-state-icon">❌</span><h3>${escapeHtml(data.message)}</h3></div>`);
      return;
    }

    const { same_skill_matches: same, complementary_matches: comp, target_user: target } = data;


    let html = `
      <div style="margin-bottom:20px; padding:16px; background:rgba(124,58,237,0.1); border-radius:14px; border:1px solid rgba(124,58,237,0.2);">
        <div style="font-size:0.8rem; color:var(--text-muted); text-transform:uppercase; letter-spacing:.07em; margin-bottom:4px;">Matching for</div>
        <div style="font-weight:700; font-size:1.1rem;">
          ${escapeHtml(target.name)}
          <span style="font-weight:400; color:var(--text-secondary); font-size:0.88rem;"> — Teaches: ${escapeHtml(target.skill_have)} · Wants: ${escapeHtml(target.skill_want)}</span>
        </div>
      </div>
    `;

    html += `<div style="margin-bottom:20px;">
      <div style="font-weight:700; font-size:0.95rem; margin-bottom:12px; display:flex; align-items:center; gap:8px;">
        <span style="background:rgba(139,92,246,0.2); padding:4px 10px; border-radius:999px; font-size:0.78rem; color:#c4b5fd;">SAME SKILL</span>
        <span style="color:var(--text-secondary); font-size:0.85rem;">Users who also teach "${escapeHtml(target.skill_have)}"</span>
      </div>`;

    if (same.length === 0) {
      html += `<p style="color:var(--text-muted); font-size:0.88rem; padding:12px 0;">No users found with the same skill.</p>`;
    } else {
      html += `<div class="match-grid" style="display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:10px;">`;
      same.forEach(u => {
        html += matchCard(u, 'same');
      });
      html += `</div>`;
    }
    html += `</div>`;

    html += `<div>
      <div style="font-weight:700; font-size:0.95rem; margin-bottom:12px; display:flex; align-items:center; gap:8px;">
        <span style="background:rgba(20,184,166,0.15); padding:4px 10px; border-radius:999px; font-size:0.78rem; color:#5eead4;">COMPLEMENTARY</span>
        <span style="color:var(--text-secondary); font-size:0.85rem;">You can exchange skills with</span>
      </div>`;

    if (comp.length === 0) {
      html += `<p style="color:var(--text-muted); font-size:0.88rem; padding:12px 0;">No complementary matches found yet.</p>`;
    } else {
      html += `<div style="display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:10px;">`;
      comp.forEach(u => {
        html += matchCard(u, 'comp');
      });
      html += `</div>`;
    }
    html += `</div>`;

    openModal(html);

  } catch (err) {
    console.error('Match error:', err);
    openModal(`<div class="empty-state">
      <span class="empty-state-icon">⚠️</span>
      <h3>Connection Error</h3>
      <p>Could not fetch matches. Is XAMPP/WAMP running?</p>
    </div>`);
  }
}

/**
 * Returns HTML for a single match card inside the modal.
 * @param {Object} u - User object
 * @param {'same'|'comp'} type - Match type
 */
function matchCard(u, type) {
  const gradient = getAvatarGradient(u.name);
  const initials = getInitials(u.name);
  const badgeLabel = type === 'same' ? 'Same Skill' : 'Complementary';

  return `
    <div class="match-card">
      <span class="match-badge ${type}">${badgeLabel}</span>
      <div style="display:flex; align-items:center; gap:10px; margin-top:8px;">
        <div class="avatar" style="width:36px; height:36px; font-size:0.8rem; background:${gradient};">${initials}</div>
        <div>
          <div class="match-name">${escapeHtml(u.name)}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">${escapeHtml(u.email)}</div>
        </div>
      </div>
      <div style="margin-top:10px; font-size:0.8rem; display:flex; flex-direction:column; gap:4px;">
        <span><span style="color:#6ee7b7; font-weight:600;">Teaches:</span> ${escapeHtml(u.skill_have)}</span>
        <span><span style="color:#fcd34d; font-weight:600;">Wants:</span> ${escapeHtml(u.skill_want)}</span>
      </div>
      ${u.reason ? `<div class="match-reason">💡 ${escapeHtml(u.reason)}</div>` : ''}
    </div>
  `;
}

/**
 * Escapes HTML special characters to prevent XSS.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Wraps matching text with a <mark> highlight span.
 * @param {string} text
 * @param {string} term
 * @returns {string} HTML string
 */
function highlight(text, term) {
  if (!term || !text) return escapeHtml(text);
  const escaped   = escapeHtml(text);
  const escapedTm = escapeHtml(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex     = new RegExp(`(${escapedTm})`, 'gi');
  return escaped.replace(regex, '<mark style="background:rgba(124,58,237,0.3);color:#c4b5fd;border-radius:3px;padding:0 2px;">$1</mark>');
}
document.addEventListener('DOMContentLoaded', () => {
  loadUsers();
});
