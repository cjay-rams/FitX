const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#main-nav');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close' : 'Menu';
  nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
const button = document.querySelector('#check-connection');
const status = document.querySelector('#connection-status');
button.addEventListener('click', async () => {
  button.disabled = true;
  status.textContent = 'Checking database connection…';
  delete status.dataset.result;
  try {
    const response = await fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(12000) });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error('Unavailable');
    status.textContent = 'Aiven MySQL connection successful.';
    status.dataset.result = 'ok';
  } catch {
    status.textContent = 'Database unavailable. Check your backend configuration.';
    status.dataset.result = 'error';
  } finally {
    button.disabled = false;
  }
});
