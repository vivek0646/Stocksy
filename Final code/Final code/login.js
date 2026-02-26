// login.js (updated)
// Client-side login/signup with password + SHA-256 hashing stored in localStorage (demo only)

(() => {
  const STORAGE_KEY = 'tradepro_user_v1';
  // Redirect to the dashboard file you uploaded previously (local path).
  const DASHBOARD_FILE = "./dashboard.html";

  const el = id => document.getElementById(id);
  const nameInput = el('name');
  const phoneInput = el('phone');
  const emailInput = el('email');
  const countryInput = el('country');
  const passwordInput = el('password');
  const confirmInput = el('confirmPassword');
  const confirmLabel = el('confirmLabel');

  const errorDiv = el('error');
  const infoDiv = el('info');
  const authForm = el('authForm');
  const modeTitle = el('modeTitle');
  const primaryBtn = el('primaryBtn');
  const switchBtn = el('switchBtn');
  const uploadBtn = el('uploadBtn');
  const uploadJSON = el('uploadJSON');
  const clearBtn = el('clearBtn');

  let mode = 'login'; // 'login' or 'signup'

  // Utility: convert ArrayBuffer to hex
  function toHex(buffer) {
    const bytes = new Uint8Array(buffer);
    let hex = '';
    for (let b of bytes) {
      const s = b.toString(16);
      hex += (s.length === 1 ? '0' + s : s);
    }
    return hex;
  }

  // Hash password with SHA-256, returns hex string
  async function hashPassword(password) {
    const enc = new TextEncoder();
    const data = enc.encode(password);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return toHex(digest);
  }

  function setMode(m) {
    mode = m;
    modeTitle.textContent = m === 'login' ? 'Login' : 'Create account';
    primaryBtn.textContent = m === 'login' ? 'Login' : 'Sign up';
    // show confirm password only in signup
    if (m === 'signup') {
      confirmLabel.style.display = 'block';
      confirmInput.style.display = 'block';
    } else {
      confirmLabel.style.display = 'none';
      confirmInput.style.display = 'none';
      confirmInput.value = '';
    }
    errorDiv.textContent = '';
    infoDiv.textContent = '';
  }

  function validateSignupInputs() {
    if (!nameInput.value.trim()) return 'Name is required';
    if (phoneInput.value && !/^\d{10}$/.test(phoneInput.value)) return 'Phone must be 10 digits';
    if (emailInput.value && !/^\S+@\S+\.\S+$/.test(emailInput.value)) return 'Email is invalid';
    if (!passwordInput.value || passwordInput.value.length < 6) return 'Password is required (min 6 chars)';
    if (passwordInput.value !== confirmInput.value) return 'Passwords do not match';
    return '';
  }

  function validateLoginInputs() {
    // require either phone or email and a password
    if (!passwordInput.value || passwordInput.value.length < 1) return 'Enter your password to login';
    if (!phoneInput.value && !emailInput.value) return 'Enter phone OR email to login';
    return '';
  }

  function downloadJSON(obj) {
    try {
      const payload = JSON.stringify(obj, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tradepro_profile.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.warn('Download failed', e);
    }
  }

  function redirectToDashboard(delay = 700) {
    setTimeout(() => {
      window.location.assign(DASHBOARD_FILE);
    }, delay);
  }

  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const u = JSON.parse(raw);
      nameInput.value = u.name || '';
      phoneInput.value = u.phone || '';
      emailInput.value = u.email || '';
      countryInput.value = u.country || 'India';
    } catch (e) {
      console.warn('Failed to parse saved profile', e);
    }
  }

  // Submit handler
  authForm.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    errorDiv.textContent = '';
    infoDiv.textContent = '';

    if (mode === 'signup') {
      const verr = validateSignupInputs();
      if (verr) { errorDiv.textContent = verr; return; }

      // hash password
      const pwdHash = await hashPassword(passwordInput.value);

      const profile = {
        name: nameInput.value.trim() || 'Guest',
        phone: phoneInput.value.trim() || '',
        email: emailInput.value.trim() || '',
        country: countryInput.value.trim() || '',
        pwdHash, // stored hashed password
        createdAt: new Date().toISOString()
      };

      // save profile
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));

      // start download and redirect
      downloadJSON(profile);
      infoDiv.textContent = 'Profile created — redirecting to dashboard...';
      redirectToDashboard(700);

    } else { // login
      const verr = validateLoginInputs();
      if (verr) { errorDiv.textContent = verr; return; }

      const storedRaw = localStorage.getItem(STORAGE_KEY);
      if (!storedRaw) {
        errorDiv.textContent = 'No user registered. Please sign up first.';
        return;
      }
      let stored;
      try { stored = JSON.parse(storedRaw); } catch (e) { errorDiv.textContent = 'Saved profile corrupted'; return; }

      // Compute hash of entered password and compare
      const enteredHash = await hashPassword(passwordInput.value);

      // Match: either phone matches and hash matches OR email matches and hash matches
      const phoneMatch = stored.phone && phoneInput.value && stored.phone === phoneInput.value.trim();
      const emailMatch = stored.email && emailInput.value && stored.email.toLowerCase() === emailInput.value.trim().toLowerCase();
      const hashMatch = stored.pwdHash && (enteredHash === stored.pwdHash);

      if ((phoneMatch || emailMatch) && hashMatch) {
        infoDiv.textContent = 'Login successful — redirecting...';
        // update last-login info
        stored.lastLogin = new Date().toISOString();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
        redirectToDashboard(250);
      } else {
        errorDiv.textContent = 'Credentials do not match. Check phone/email and password.';
      }
    }
  });

  switchBtn.addEventListener('click', () => {
    setMode(mode === 'login' ? 'signup' : 'login');
  });

  uploadBtn.addEventListener('click', () => uploadJSON.click());
  uploadJSON.addEventListener('change', (ev) => {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        nameInput.value = data.name || '';
        phoneInput.value = data.phone || '';
        emailInput.value = data.email || '';
        countryInput.value = data.country || 'India';
        infoDiv.textContent = 'Profile loaded from JSON — click Sign up or Login to save.';
        errorDiv.textContent = '';
      } catch (err) {
        errorDiv.textContent = 'Invalid JSON file';
        infoDiv.textContent = '';
      }
    };
    reader.readAsText(file);
    ev.target.value = '';
  });

  clearBtn.addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    nameInput.value = '';
    phoneInput.value = '';
    emailInput.value = '';
    countryInput.value = 'India';
    passwordInput.value = '';
    confirmInput.value = '';
    errorDiv.textContent = '';
    infoDiv.textContent = 'Cleared saved profile from localStorage.';
  });

  // restrict phone input to digits
  phoneInput.addEventListener('input', () => {
    phoneInput.value = phoneInput.value.replace(/\D/g, '').slice(0, 10);
  });

  // init UI
  loadSaved();
  setMode('login');

  
})();
