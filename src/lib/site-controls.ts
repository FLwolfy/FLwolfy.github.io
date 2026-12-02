const root = document.documentElement;
const theme = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
const grid = document.querySelector<HTMLButtonElement>('[data-grid-toggle]');
const system = window.matchMedia('(prefers-color-scheme: dark)');

function isDark() {
  return root.dataset.theme ? root.dataset.theme === 'dark' : system.matches;
}

function store(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch {}
}

function sync() {
  theme?.setAttribute('aria-pressed', String(isDark()));
  grid?.setAttribute('aria-pressed', String(root.dataset.grid === 'on'));
}

function toggleGrid() {
  root.dataset.grid = root.dataset.grid === 'on' ? 'off' : 'on';
  store('flwolfy-grid', root.dataset.grid);
  sync();
}

theme?.addEventListener('click', () => {
  root.dataset.theme = isDark() ? 'light' : 'dark';
  store('flwolfy-theme', root.dataset.theme);
  sync();
});
grid?.addEventListener('click', toggleGrid);
system.addEventListener('change', sync);
document.addEventListener('keydown', (event) => {
  if (event.key.toLowerCase() !== 'g' || event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return;
  toggleGrid();
});
sync();
