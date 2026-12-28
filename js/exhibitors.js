const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const grid = $('#exGrid');
const cards = $$('.ex-col');
const panel = $('#filterPanel');
const total = $('#count').textContent;

const checked = (name) => $$(`input[name="${name}"]:checked`).map((i) => i.value);
// card ki list mein se koi ek value match ho (kuch select nahi to sab dikhao)
const match = (data, selected) => !selected.length || data.split('|').some((v) => selected.includes(v));

function applyFilters() {
  const keyword = $('#keyword').value.trim().toLowerCase();
  const city = [$('#city').value].filter(Boolean);
  const event = [$('#event').value].filter(Boolean);
  const industry = checked('industry'), events = checked('event'), places = checked('location');
  let shown = 0;

  cards.forEach((c) => {
    const d = c.dataset;
    const text = (c.textContent + ' ' + d.industry).toLowerCase();
    const ok = (!keyword || text.includes(keyword)) &&
      match(d.city, city) && match(d.city, places) &&
      match(d.event, event) && match(d.event, events) &&
      match(d.industry, industry);
    c.classList.toggle('d-none', !ok);
    if (ok) shown++;
  });

  const filtered = keyword || city.length || event.length || industry.length || events.length || places.length;
  $('#count').textContent = filtered ? `${shown} Exhibitors` : total;
  $('#noResult').classList.toggle('d-none', shown > 0);
}

$('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); applyFilters(); });
panel.addEventListener('change', applyFilters);
$('#clearAll').addEventListener('click', (e) => {
  e.preventDefault();
  panel.reset();
  $('#searchForm').reset();
  applyFilters();
});

$$('.show-more[data-label]').forEach((btn) => btn.addEventListener('click', () => {
  const hidden = btn.previousElementSibling.classList.toggle('d-none');
  btn.textContent = hidden ? `+ ${btn.dataset.label}` : '- Show Less';
}));

$$('.filter-head').forEach((btn) => {
  const target = $(btn.dataset.bsTarget);
  const icon = btn.querySelector('i');
  target.addEventListener('show.bs.collapse', () => { icon.className = 'bi bi-chevron-up'; });
  target.addEventListener('hide.bs.collapse', () => { icon.className = 'bi bi-chevron-down'; });
});

$('#sort').addEventListener('change', (e) => {
  const sorters = {
    relevance: (a, b) => a.dataset.order - b.dataset.order,
    az: (a, b) => a.dataset.name.localeCompare(b.dataset.name),
    za: (a, b) => b.dataset.name.localeCompare(a.dataset.name)
  };
  [...cards].sort(sorters[e.target.value]).forEach((c) => grid.appendChild(c));
});

$$('.view-btn').forEach((btn) => btn.addEventListener('click', () => {
  $$('.view-btn').forEach((b) => b.classList.toggle('active', b === btn));
  grid.classList.toggle('list-view', btn.dataset.view === 'list');
}));

$$('.fav').forEach((btn) => btn.addEventListener('click', () => {
  const on = btn.getAttribute('aria-pressed') !== 'true';
  btn.setAttribute('aria-pressed', on);
  btn.firstElementChild.className = on ? 'bi bi-heart-fill' : 'bi bi-heart';
}));

$('#headerSearch').addEventListener('click', () => {
  $('#keyword').focus();
  $('#keyword').scrollIntoView({ behavior: 'smooth', block: 'center' });
});
