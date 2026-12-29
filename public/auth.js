const page = document.body.dataset.page;
const message = document.querySelector('#form-message');
function showMessage(text, kind='error') {
  if (message) { message.textContent = text; message.dataset.kind = kind; }
}
async function callAuth(action, body) {
  const response = await fetch('/api/auth?action=' + action, {
    method: action === 'me' ? 'GET' : 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    ...(action === 'me' ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
  });
  let data;
  try { data = await response.json(); }
  catch { throw new Error('Unable to contact the server. Please try again.'); }
  return { response, data };
}
document.querySelectorAll('.show-pass').forEach(toggle => toggle.addEventListener('click', () => {
  const input = toggle.parentElement.querySelector('input');
  const visible = input.type === 'password';
  input.type = visible ? 'text' : 'password';
  toggle.textContent = visible ? 'Hide' : 'Show';
  toggle.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
  toggle.setAttribute('aria-pressed', String(visible));
}));
if (page === 'login' || page === 'register') {
  const form = document.querySelector('#auth-form');
  if (page === 'login' && new URLSearchParams(location.search).get('registered') === '1') showMessage('Account created. You can now sign in.', 'success');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (page === 'register' && data.password !== data.confirm_password) return showMessage('Passwords do not match.');
    delete data.confirm_password;
    const button = form.querySelector('button[type=submit]');
    button.disabled = true;
    showMessage('');
    try {
      const result = await callAuth(page === 'login' ? 'login' : 'register', data);
      if (!result.response.ok || !result.data.ok) return showMessage(result.data.message || 'Unable to continue.');
      location.replace(page === 'login' ? '/dashboard.html' : '/login.html?registered=1');
    } catch { showMessage('Could not connect to the server. Please try again.'); }
    finally { button.disabled = false; }
  });
} else if (page === 'dashboard') {
  const load = document.querySelector('#account-loading');
  (async () => {
    try {
      const { response, data } = await callAuth('me');
      if (response.status === 401) { location.replace('/login.html'); return; }
      if (!response.ok || !data.ok) { load.textContent = 'Unable to check your account. Please refresh to try again.'; return; }
      const user = data.user;
      document.querySelector('#welcome-name').textContent = 'Welcome, ' + user.full_name;
      document.querySelector('#account-name').textContent = user.full_name;
      document.querySelector('#account-email').textContent = user.email;
      document.querySelector('#account-role').textContent = user.role;
      load.hidden = true;
      document.querySelector('#account-content').hidden = false;
    } catch { load.textContent = 'Unable to check your account. Please refresh to try again.'; }
  })();
  document.querySelector('#logout').addEventListener('click', async event => {
    const button = event.currentTarget; button.disabled = true;
    try {
      const { response, data } = await callAuth('logout', {});
      if (!response.ok || !data.ok) throw new Error();
      location.replace('/login.html');
    } catch { showMessage('Unable to log out. Please try again.'); button.disabled = false; }
  });
}
