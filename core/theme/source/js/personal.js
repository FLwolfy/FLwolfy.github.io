const filters = document.querySelector('[data-work-filters]');
if (filters) {
  const buttons = [...filters.querySelectorAll('button')];
  const cards = [...document.querySelectorAll('[data-work-tags]')]
    .map(card => ({ card, tags: JSON.parse(card.dataset.workTags) }));
  const count = document.querySelector('[data-work-count]');
  filters.hidden = false;
  count.hidden = false;
  function select(button) {
    const tag = button.dataset.workFilter;
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    let visible = 0;
    cards.forEach(({ card, tags }) => {
      card.hidden = tag !== undefined && !tags.includes(tag);
      if (!card.hidden) visible++;
    });
    count.textContent = `${visible} ${visible === 1 ? 'project' : 'projects'}`;
  }
  buttons.forEach(button => button.addEventListener('click', () => select(button)));
  select(buttons[0]);
}

const printCV = document.querySelector('[data-print-cv]');
if (printCV) {
  printCV.hidden = false;
  printCV.addEventListener('click', () => window.print());
}
