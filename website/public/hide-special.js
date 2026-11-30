// Hides the special opening hours whose last day has passed since the build (decision d103); no request. "en-CA" writes YYYY-MM-DD,
// the stores' time zone decides the day. A block whose entries are all over is hidden with them.
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date());
for (const block of document.querySelectorAll('[data-special]')) {
  const items = Array.from(block.querySelectorAll('[data-until]'));
  for (const item of items) item.hidden = (item.dataset.until ?? '') < today;
  block.hidden = items.every((item) => item.hidden);
}
