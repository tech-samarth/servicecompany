/* ─── NEXUS AGENCY — main.js ─────────────────────────────── */

// ─── GOOGLE SHEETS CONFIG ─────────────────────────────────
// Replace these with your actual values
const SHEET_CONFIG = {
  // Your Google Apps Script Web App URL (from Deploy > New Deployment)
  WEB_APP_URL: 'https://script.google.com/macros/s/AKfycbzLtXVYT9Ie6dGAbEfmzHb6j18JNyTYydZE4vlmRdk2QKpfNQ_7Zo2glx4HZgqYYkquig/exec',
  // Sheet name for submissions
  SHEET_NAME: 'Applications'
};

// ─── CUSTOM CURSOR ────────────────────────────────────────
const cursor = document.querySelector('.cursor');
const follower = document.querySelector('.cursor-follower');
let mouseX = 0, mouseY = 0;
let followerX = 0, followerY = 0;

if (cursor && follower) {
  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    cursor.style.transform = `translate(${mouseX - 5}px, ${mouseY - 5}px)`;
  });

  function animateFollower() {
    followerX += (mouseX - followerX - 18) * 0.12;
    followerY += (mouseY - followerY - 18) * 0.12;
    follower.style.transform = `translate(${followerX}px, ${followerY}px)`;
    requestAnimationFrame(animateFollower);
  }
  animateFollower();

  document.querySelectorAll('a, button, .service-card, .service-option, .sidebar-item').forEach(el => {
    el.addEventListener('mouseenter', () => follower.classList.add('expand'));
    el.addEventListener('mouseleave', () => follower.classList.remove('expand'));
  });
}

// ─── NAVBAR SCROLL ────────────────────────────────────────
const navbar = document.querySelector('.navbar');
if (navbar) {
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  });
}

// ─── MOBILE NAV ───────────────────────────────────────────
const hamburger = document.querySelector('.hamburger');
const mobileNav = document.querySelector('.mobile-nav');
const mobileClose = document.querySelector('.mobile-close');

if (hamburger && mobileNav) {
  hamburger.addEventListener('click', () => {
    mobileNav.classList.add('open');
    document.body.style.overflow = 'hidden';
  });
  mobileNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      mobileNav.classList.remove('open');
      document.body.style.overflow = '';
    });
  });
  if (mobileClose) {
    mobileClose.addEventListener('click', () => {
      mobileNav.classList.remove('open');
      document.body.style.overflow = '';
    });
  }
}

// ─── SCROLL REVEAL ────────────────────────────────────────
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      revealObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// ─── SERVICE SELECTOR ─────────────────────────────────────
document.querySelectorAll('.service-option').forEach(option => {
  option.addEventListener('click', () => {
    const checkbox = option.querySelector('input[type="checkbox"]');
    option.classList.toggle('selected');
    if (checkbox) checkbox.checked = option.classList.contains('selected');
  });
});

// ─── FORM SUBMISSION (Google Sheets) ─────────────────────
const applicationForm = document.getElementById('applicationForm');
const submitBtn = document.getElementById('submitBtn');
const successMsg = document.getElementById('successMsg');

if (applicationForm) {
  applicationForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const selectedServices = [...document.querySelectorAll('.service-option.selected')]
      .map(el => el.dataset.service).join(', ');

    if (!selectedServices) {
      showToast('Please select at least one service.', 'error');
      return;
    }

    const formData = {
      timestamp: new Date().toISOString(),
      companyName: document.getElementById('companyName').value.trim(),
      contactName: document.getElementById('contactName').value.trim(),
      email: document.getElementById('email').value.trim(),
      phone: document.getElementById('phone').value.trim(),
      website: document.getElementById('website').value.trim(),
      industry: document.getElementById('industry').value,
      companySize: document.getElementById('companySize').value,
      services: selectedServices,
      budget: document.getElementById('budget').value,
      timeline: document.getElementById('timeline').value,
      description: document.getElementById('description').value.trim(),
      status: 'Pending'
    };

    // Validate
    if (!formData.companyName || !formData.contactName || !formData.email) {
      showToast('Please fill in all required fields.', 'error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner"></span> Submitting...';

    try {
      const res = await fetch(SHEET_CONFIG.WEB_APP_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      // no-cors doesn't return response body, so assume success
      applicationForm.style.display = 'none';
      if (successMsg) successMsg.style.display = 'block';
      showToast('Application submitted successfully!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to submit. Please try again.', 'error');
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Submit Application →';
    }
  });
}

// ─── TOAST ────────────────────────────────────────────────
function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = (type === 'success' ? '✓ ' : '✗ ') + msg;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove('show'), 3500);
}

// ─── ADMIN PANEL ──────────────────────────────────────────
const ADMIN_PASS = 'nexus2024'; // Change this!

const loginForm = document.getElementById('adminLoginForm');
const adminLayout = document.querySelector('.admin-layout');
const adminLoginPage = document.querySelector('.admin-login');

if (loginForm) {
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const pass = document.getElementById('adminPass').value;
    if (pass === ADMIN_PASS) {
      adminLoginPage.style.display = 'none';
      adminLayout.classList.add('active');
      loadApplications();
    } else {
      showToast('Invalid password.', 'error');
    }
  });
}

// ─── ADMIN: LOAD DATA FROM SHEETS ─────────────────────────
let allApplications = [];

async function loadApplications() {
  const tbody = document.getElementById('applicationsBody');
  if (!tbody) return;
  tbody.innerHTML = `<tr class="loading-row"><td colspan="7">⟳ Loading applications...</td></tr>`;

  try {
    const res = await fetch(SHEET_CONFIG.WEB_APP_URL + '?action=get');
    const data = await res.json();
    allApplications = data.applications || [];
    renderTable(allApplications);
    updateStats(allApplications);
  } catch (err) {
    console.error(err);
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">Could not load data. Check your Google Apps Script URL.</td></tr>`;
  }
}

function renderTable(apps) {
  const tbody = document.getElementById('applicationsBody');
  if (!tbody) return;
  if (!apps.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">No applications found.</td></tr>`;
    return;
  }
  tbody.innerHTML = apps.map((app, i) => `
    <tr>
      <td>${app.companyName || '—'}</td>
      <td>${app.contactName || '—'}</td>
      <td>${app.services || '—'}</td>
      <td>${app.budget || '—'}</td>
      <td>${formatDate(app.timestamp)}</td>
      <td><span class="tag ${statusClass(app.status)}">${app.status || 'Pending'}</span></td>
      <td>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="action-btn action-btn-view" onclick="viewApp(${i})">👁 View</button>
          <button class="action-btn action-btn-approve" onclick="updateStatus(${i}, 'Approved')">✓</button>
          <button class="action-btn action-btn-reject" onclick="updateStatus(${i}, 'Rejected')">✗</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function statusClass(s) {
  if (!s || s === 'Pending') return 'tag-gold';
  if (s === 'Approved') return 'tag-green';
  if (s === 'Rejected') return 'tag-red';
  if (s === 'In Progress') return 'tag-blue';
  return 'tag-gold';
}

function formatDate(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  return isNaN(d) ? ts : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function updateStats(apps) {
  const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setEl('statTotal', apps.length);
  setEl('statPending', apps.filter(a => !a.status || a.status === 'Pending').length);
  setEl('statApproved', apps.filter(a => a.status === 'Approved').length);
  setEl('statRejected', apps.filter(a => a.status === 'Rejected').length);
}

// ─── VIEW APPLICATION MODAL ───────────────────────────────
window.viewApp = function(i) {
  const app = allApplications[i];
  if (!app) return;
  const modal = document.getElementById('appModal');
  if (!modal) return;

  document.getElementById('modal-company').textContent = app.companyName || '—';
  document.getElementById('modal-contact').textContent = app.contactName || '—';
  document.getElementById('modal-email').textContent = app.email || '—';
  document.getElementById('modal-phone').textContent = app.phone || '—';
  document.getElementById('modal-website').textContent = app.website || '—';
  document.getElementById('modal-industry').textContent = app.industry || '—';
  document.getElementById('modal-size').textContent = app.companySize || '—';
  document.getElementById('modal-services').textContent = app.services || '—';
  document.getElementById('modal-budget').textContent = app.budget || '—';
  document.getElementById('modal-timeline').textContent = app.timeline || '—';
  document.getElementById('modal-desc').textContent = app.description || '—';
  document.getElementById('modal-date').textContent = formatDate(app.timestamp);
  document.getElementById('modal-status').innerHTML = `<span class="tag ${statusClass(app.status)}">${app.status || 'Pending'}</span>`;
  document.getElementById('modal-row').dataset.idx = i;

  modal.querySelector('.modal-overlay').classList.add('open');
};

window.closeModal = function() {
  document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
};

document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) window.closeModal();
  });
});

// ─── UPDATE STATUS ────────────────────────────────────────
window.updateStatus = async function(i, status) {
  const app = allApplications[i];
  if (!app) return;

  try {
    await fetch(SHEET_CONFIG.WEB_APP_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update', email: app.email, timestamp: app.timestamp, status })
    });

    allApplications[i].status = status;
    renderTable(getFilteredApps());
    updateStats(allApplications);
    showToast(`Application marked as ${status}`, 'success');
    window.closeModal();
  } catch (err) {
    showToast('Update failed. Try again.', 'error');
  }
};

// ─── ADMIN SEARCH & FILTER ────────────────────────────────
const searchInput = document.getElementById('searchInput');
const filterStatus = document.getElementById('filterStatus');

function getFilteredApps() {
  let filtered = [...allApplications];
  const query = searchInput?.value.toLowerCase() || '';
  const status = filterStatus?.value || '';
  if (query) {
    filtered = filtered.filter(a =>
      (a.companyName || '').toLowerCase().includes(query) ||
      (a.contactName || '').toLowerCase().includes(query) ||
      (a.email || '').toLowerCase().includes(query) ||
      (a.services || '').toLowerCase().includes(query)
    );
  }
  if (status) filtered = filtered.filter(a => (a.status || 'Pending') === status);
  return filtered;
}

if (searchInput) searchInput.addEventListener('input', () => renderTable(getFilteredApps()));
if (filterStatus) filterStatus.addEventListener('change', () => renderTable(getFilteredApps()));

// ─── ADMIN SIDEBAR NAVIGATION ─────────────────────────────
document.querySelectorAll('.sidebar-item[data-panel]').forEach(item => {
  item.addEventListener('click', () => {
    document.querySelectorAll('.sidebar-item').forEach(i => i.classList.remove('active'));
    document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
    item.classList.add('active');
    const panel = document.getElementById('panel-' + item.dataset.panel);
    if (panel) panel.classList.add('active');

    if (item.dataset.panel === 'applications') loadApplications();
  });
});

// ─── ADMIN: EXPORT CSV ────────────────────────────────────
window.exportCSV = function() {
  if (!allApplications.length) { showToast('No data to export.', 'error'); return; }
  const headers = ['Timestamp','Company','Contact','Email','Phone','Website','Industry','Size','Services','Budget','Timeline','Description','Status'];
  const rows = allApplications.map(a => [
    a.timestamp, a.companyName, a.contactName, a.email, a.phone,
    a.website, a.industry, a.companySize, a.services,
    a.budget, a.timeline, a.description, a.status
  ].map(v => `"${(v||'').replace(/"/g,'""')}"`));
  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'nexus-applications.csv'; a.click();
  URL.revokeObjectURL(url);
  showToast('CSV exported!', 'success');
};

// ─── ADMIN: LOGOUT ────────────────────────────────────────
window.adminLogout = function() {
  if (adminLayout) adminLayout.classList.remove('active');
  if (adminLoginPage) adminLoginPage.style.display = 'flex';
};

// ─── SMOOTH ACTIVE NAV ────────────────────────────────────
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');

if (sections.length && navLinks.length) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(l => l.classList.remove('active'));
        const active = document.querySelector(`.nav-links a[href="#${entry.target.id}"]`);
        if (active) active.classList.add('active');
      }
    });
  }, { threshold: 0.4 });
  sections.forEach(s => sectionObserver.observe(s));
}

// ─── COUNTER ANIMATION ────────────────────────────────────
function animateCounter(el, target, suffix = '') {
  let current = 0;
  const step = target / 60;
  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = Math.floor(current) + suffix;
    if (current >= target) clearInterval(timer);
  }, 16);
}

const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const el = entry.target;
      const target = parseInt(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      animateCounter(el, target, suffix);
      counterObserver.unobserve(el);
    }
  });
}, { threshold: 0.5 });

document.querySelectorAll('[data-count]').forEach(el => counterObserver.observe(el));
