/**
 * EPR Solution — script.js
 * All vanilla JS behavior for the landing page.
 *
 * REPLACE: When deploying, update API_URL to your Render.com backend URL.
 * Example: const API_URL = 'https://epr-solution-api.onrender.com';
 */

// ─────────────────────────────────────────────
// API CONFIGURATION
// Requests go to /api/* which Netlify proxies to Render
// via _redirects — no CORS issues.
// ─────────────────────────────────────────────
const API_URL = '';

// ─────────────────────────────────────────────
// SERVER WAKE-UP PING
// Render.com free tier spins down after inactivity.
// Ping via Netlify proxy on page load so the server
// is warm by the time the user submits the form.
// ─────────────────────────────────────────────
(function wakeUpServer() {
  fetch('/api/health', { method: 'GET', cache: 'no-store' })
    .then(() => console.log('[EPR] Backend server is warm and ready.'))
    .catch(() => console.warn('[EPR] Backend wake-up ping failed — server may be cold starting.'));
})();

// ═══════════════════════════════════════════════════════════
// 1. ANNOUNCEMENT BAR DISMISS
// ═══════════════════════════════════════════════════════════
(function initAnnouncementBar() {
  const bar   = document.getElementById('announcement-bar');
  const close = document.getElementById('close-announcement');
  if (!bar || !close) return;

  // Restore dismissed state from session storage
  if (sessionStorage.getItem('ann-dismissed') === '1') {
    bar.classList.add('hidden');
  }

  close.addEventListener('click', () => {
    bar.style.maxHeight = bar.offsetHeight + 'px';
    bar.style.overflow  = 'hidden';
    bar.style.transition = 'max-height 0.3s ease, padding 0.3s ease, opacity 0.3s ease';
    requestAnimationFrame(() => {
      bar.style.maxHeight = '0';
      bar.style.padding   = '0';
      bar.style.opacity   = '0';
    });
    setTimeout(() => bar.classList.add('hidden'), 320);
    sessionStorage.setItem('ann-dismissed', '1');
  });
})();


// ═══════════════════════════════════════════════════════════
// 2. STICKY NAVBAR — add shadow / bg on scroll
// ═══════════════════════════════════════════════════════════
(function initNavbarScroll() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;

  function onScroll() {
    if (window.scrollY > 20) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); // Run once on load
})();


// ═══════════════════════════════════════════════════════════
// 3. MOBILE HAMBURGER MENU
// ═══════════════════════════════════════════════════════════
(function initHamburger() {
  const hamburger = document.getElementById('hamburger');
  const navLinks  = document.getElementById('nav-links');
  if (!hamburger || !navLinks) return;

  function toggleMenu(forceClose) {
    const isOpen = hamburger.classList.contains('open');
    const shouldOpen = forceClose ? false : !isOpen;

    hamburger.classList.toggle('open', shouldOpen);
    navLinks.classList.toggle('open', shouldOpen);
    hamburger.setAttribute('aria-expanded', String(shouldOpen));
  }

  hamburger.addEventListener('click', () => toggleMenu());

  // Close menu on nav link click
  navLinks.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => toggleMenu(true));
  });

  // Close menu on outside click
  document.addEventListener('click', (e) => {
    if (!hamburger.contains(e.target) && !navLinks.contains(e.target)) {
      toggleMenu(true);
    }
  });
})();


// ═══════════════════════════════════════════════════════════
// 4. ACTIVE NAV LINK BASED ON SCROLL (Intersection Observer)
// ═══════════════════════════════════════════════════════════
(function initActiveNav() {
  const sections  = document.querySelectorAll('main section[id]');
  const navLinks  = document.querySelectorAll('.nav-link[data-section]');
  if (!sections.length || !navLinks.length) return;

  const sectionMap = {};
  navLinks.forEach(link => {
    sectionMap[link.dataset.section] = link;
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(l => l.classList.remove('active'));
        const activeLink = sectionMap[entry.target.id];
        if (activeLink) activeLink.classList.add('active');
      }
    });
  }, {
    rootMargin: '-40% 0px -55% 0px',
    threshold: 0
  });

  sections.forEach(sec => observer.observe(sec));
})();


// ═══════════════════════════════════════════════════════════
// 5. SCROLL-REVEAL ANIMATIONS (Intersection Observer)
// ═══════════════════════════════════════════════════════════
(function initScrollReveal() {
  const elements = document.querySelectorAll('.reveal-up');
  if (!elements.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target); // Animate only once
      }
    });
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -40px 0px'
  });

  elements.forEach(el => observer.observe(el));
})();


// ═══════════════════════════════════════════════════════════
// 6. COPYRIGHT YEAR
// ═══════════════════════════════════════════════════════════
(function initYear() {
  const yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();


// ═══════════════════════════════════════════════════════════
// 7. FORM UTILITIES — validation, spinner, messages
// ═══════════════════════════════════════════════════════════

/**
 * Validate a form field and show inline error.
 * @param {HTMLInputElement} field
 * @param {string} errorId - id of the <span> to put the error in
 * @returns {boolean} - true if valid
 */
function validateField(field, errorId) {
  const errorEl = document.getElementById(errorId);
  if (!errorEl) return true;

  let msg = '';
  const val = field.value.trim();

  if (field.required && !val) {
    msg = 'This field is required.';
  } else if (field.type === 'email' && val) {
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(val)) msg = 'Please enter a valid email address.';
  } else if (field.type === 'tel' && val) {
    const phoneRe = /^[6-9]\d{9}$/;
    if (!phoneRe.test(val.replace(/[\s\-()]/g, ''))) msg = 'Please enter a valid 10-digit Indian mobile number.';
  }

  errorEl.textContent = msg;
  field.classList.toggle('error', !!msg);
  return !msg;
}

/**
 * Clear all errors in a form.
 */
function clearFormErrors(form) {
  form.querySelectorAll('.field-error').forEach(el => el.textContent = '');
  form.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
}

/**
 * Show form-level success or error message.
 * @param {string} msgElId  - id of the message container
 * @param {'success'|'error'} type
 * @param {string} text
 */
function showFormMessage(msgElId, type, text) {
  const el = document.getElementById(msgElId);
  if (!el) return;
  el.textContent = text;
  el.className = `form-message ${type}`;
}

function hideFormMessage(msgElId) {
  const el = document.getElementById(msgElId);
  if (!el) return;
  el.className = 'form-message';
  el.textContent = '';
}

/**
 * Set button loading state.
 */
function setButtonLoading(btn, isLoading) {
  if (!btn) return;
  btn.classList.toggle('loading', isLoading);
  btn.disabled = isLoading;
}


// ═══════════════════════════════════════════════════════════
// 8. SHARED FORM SUBMISSION HANDLER (Hero + Contact)
// ═══════════════════════════════════════════════════════════

/**
 * Submit contact form data to the backend API.
 * Used by both hero form and contact section form.
 *
 * @param {object} formData  - { name, company?, phone, email, city?, epr_category?, message? }
 * @param {HTMLButtonElement} submitBtn
 * @param {string} msgElId  - id of the form message element
 * @param {HTMLFormElement} form
 */
async function submitContactForm(formData, submitBtn, msgElId, form) {
  setButtonLoading(submitBtn, true);
  hideFormMessage(msgElId);

  // Show a 'warming up' message if the server takes more than 5 seconds
  // (Render.com free tier cold starts can take 30-60s)
  const slowTimer = setTimeout(() => {
    showFormMessage(
      msgElId,
      'info',
      '⏳ Our server is warming up, please wait a moment... (this can take up to 30 seconds on first use)'
    );
  }, 5000);

  // 35-second timeout so the UI doesn't hang indefinitely
  const controller = new AbortController();
  const timeoutId  = setTimeout(() => controller.abort(), 35000);

  try {
    const res = await fetch(`${API_URL}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
      signal: controller.signal
    });

    clearTimeout(slowTimer);
    clearTimeout(timeoutId);

    const data = await res.json().catch(() => ({}));

    if (res.ok && data.success) {
      showFormMessage(msgElId, 'success', '✅ Submitted! Our expert will contact you within 2 hours.');
      form.reset();
      clearFormErrors(form);
    } else {
      showFormMessage(msgElId, 'error', data.message || '❌ Something went wrong. Please try again or call us directly.');
    }
  } catch (err) {
    clearTimeout(slowTimer);
    clearTimeout(timeoutId);

    if (err.name === 'AbortError') {
      // Request timed out — server is likely still cold starting
      showFormMessage(
        msgElId,
        'error',
        '❌ Server is taking too long to respond. Please try again in 30 seconds, or call/WhatsApp us directly.'
      );
    } else {
      // Network / server down
      showFormMessage(msgElId, 'error', '❌ Could not reach our server. Please call us directly or try again later.');
    }
    console.error('[EPR Contact Form] Error:', err);
  } finally {
    setButtonLoading(submitBtn, false);
  }
}

/**
 * Debounce helper — prevents double form submissions.
 */
function debounce(fn, delay = 500) {
  let timer;
  return function (...args) {
    if (timer) return; // Ignore if already waiting
    fn.apply(this, args);
    timer = setTimeout(() => { timer = null; }, delay);
  };
}


// ═══════════════════════════════════════════════════════════
// 9. HERO FORM SETUP
// ═══════════════════════════════════════════════════════════
(function initHeroForm() {
  const form      = document.getElementById('hero-form');
  const submitBtn = document.getElementById('hero-submit');
  if (!form || !submitBtn) return;

  // Inline validation on blur
  form.querySelectorAll('input, select, textarea').forEach(field => {
    field.addEventListener('blur', () => {
      if (field.dataset.errorId) validateField(field, field.dataset.errorId);
    });
  });
  // Map error IDs
  const fieldErrorMap = {
    'hero-name':  'hero-name-error',
    'hero-phone': 'hero-phone-error',
    'hero-email': 'hero-email-error'
  };
  Object.keys(fieldErrorMap).forEach(fieldId => {
    const f = document.getElementById(fieldId);
    if (f) {
      f.addEventListener('blur', () => validateField(f, fieldErrorMap[fieldId]));
      f.addEventListener('input', () => {
        if (f.classList.contains('error')) validateField(f, fieldErrorMap[fieldId]);
      });
    }
  });

  const handleSubmit = debounce(async (e) => {
    e.preventDefault();

    // Validate required fields
    const nameField  = document.getElementById('hero-name');
    const phoneField = document.getElementById('hero-phone');
    const emailField = document.getElementById('hero-email');

    const isNameOk  = validateField(nameField,  'hero-name-error');
    const isPhoneOk = validateField(phoneField, 'hero-phone-error');
    const isEmailOk = validateField(emailField, 'hero-email-error');

    if (!isNameOk || !isPhoneOk || !isEmailOk) return;

    const formData = {
      name:         nameField.value.trim(),
      phone:        phoneField.value.trim(),
      email:        emailField.value.trim(),
      city:         document.getElementById('hero-city')?.value.trim()     || '',
      epr_category: document.getElementById('hero-category')?.value        || '',
      message:      document.getElementById('hero-message')?.value.trim()  || ''
    };

    await submitContactForm(formData, submitBtn, 'hero-form-msg', form);
  }, 1000);

  form.addEventListener('submit', handleSubmit);
})();


// ═══════════════════════════════════════════════════════════
// 10. CONTACT SECTION FORM SETUP
// ═══════════════════════════════════════════════════════════
(function initContactForm() {
  const form      = document.getElementById('contact-form');
  const submitBtn = document.getElementById('contact-submit');
  if (!form || !submitBtn) return;

  const fieldErrorMap = {
    'c-name':    'c-name-error',
    'c-company': 'c-company-error',
    'c-phone':   'c-phone-error',
    'c-email':   'c-email-error'
  };

  Object.keys(fieldErrorMap).forEach(fieldId => {
    const f = document.getElementById(fieldId);
    if (f) {
      f.addEventListener('blur', () => validateField(f, fieldErrorMap[fieldId]));
      f.addEventListener('input', () => {
        if (f.classList.contains('error')) validateField(f, fieldErrorMap[fieldId]);
      });
    }
  });

  const handleSubmit = debounce(async (e) => {
    e.preventDefault();

    const nameField    = document.getElementById('c-name');
    const companyField = document.getElementById('c-company');
    const phoneField   = document.getElementById('c-phone');
    const emailField   = document.getElementById('c-email');

    const isNameOk    = validateField(nameField,    'c-name-error');
    const isCompanyOk = validateField(companyField, 'c-company-error');
    const isPhoneOk   = validateField(phoneField,   'c-phone-error');
    const isEmailOk   = validateField(emailField,   'c-email-error');

    if (!isNameOk || !isCompanyOk || !isPhoneOk || !isEmailOk) return;

    const formData = {
      name:         nameField.value.trim(),
      company:      companyField.value.trim(),
      phone:        phoneField.value.trim(),
      email:        emailField.value.trim(),
      city:         document.getElementById('c-city')?.value.trim()        || '',
      epr_category: document.getElementById('c-category')?.value           || '',
      message:      document.getElementById('c-message')?.value.trim()     || ''
    };

    await submitContactForm(formData, submitBtn, 'contact-form-msg', form);
  }, 1000);

  form.addEventListener('submit', handleSubmit);
})();


// ═══════════════════════════════════════════════════════════
// 11. SMOOTH SCROLL FOR ALL ANCHOR LINKS
// ═══════════════════════════════════════════════════════════
(function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const targetId = this.getAttribute('href').slice(1);
      if (!targetId) return;
      const target = document.getElementById(targetId);
      if (!target) return;
      e.preventDefault();

      const navbarH = document.getElementById('navbar')?.offsetHeight || 70;
      const offsetTop = target.getBoundingClientRect().top + window.scrollY - navbarH - 8;

      window.scrollTo({ top: offsetTop, behavior: 'smooth' });
    });
  });
})();


// ═══════════════════════════════════════════════════════════
// 12. WHATSAPP FAB — show after slight delay on load
// ═══════════════════════════════════════════════════════════
(function initWhatsAppFab() {
  const fab = document.getElementById('whatsapp-fab');
  if (!fab) return;
  // Already visible by default via CSS; pulse animation handles attention
})();
