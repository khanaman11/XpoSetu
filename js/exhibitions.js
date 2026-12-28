const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const grid = $('#eventGrid');
const cards = $$('.event-col');
const panel = $('#filterPanel');
const total = $('#count').textContent;

const checked = (name) => $$(`input[name="${name}"]:checked`).map((i) => i.value);
const day = (s) => new Date(s + 'T00:00:00');

// Search box + sidebar filters dono ek saath lagte hain
function applyFilters() {
  const keyword = $('#keyword').value.trim().toLowerCase();
  const city = $('#city').value;
  const date = $('#date').value;
  const industries = checked('industry');
  const cities = checked('city');
  const when = checked('when')[0];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let shown = 0;

  cards.forEach((c) => {
    const d = c.dataset;
    let ok = (!keyword || c.textContent.toLowerCase().includes(keyword)) &&
      (!city || d.city === city) &&
      (!date || (date >= d.start && date <= d.end)) &&
      (!industries.length || industries.includes(d.industry)) &&
      (!cities.length || cities.includes(d.city));

    if (ok && when === 'custom') {
      const from = $('#from').value, to = $('#to').value;
      ok = (!from || d.end >= from) && (!to || d.start <= to);
    } else if (ok && when !== 'all') {
      const limit = new Date(today); limit.setDate(limit.getDate() + Number(when));
      ok = day(d.end) >= today && day(d.start) <= limit;
    }
    c.classList.toggle('d-none', !ok);
    if (ok) shown++;
  });

  const filtered = keyword || city || date || industries.length || cities.length || when !== 'all';
  $('#count').textContent = filtered ? `(${shown} Results)` : total;
  $('#noResult').classList.toggle('d-none', shown > 0);
}

$('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); applyFilters(); });
panel.addEventListener('submit', (e) => { e.preventDefault(); applyFilters(); });
panel.addEventListener('change', () => {
  $('#customRange').classList.toggle('d-none', checked('when')[0] !== 'custom');
});
$('#clearAll').addEventListener('click', () => {
  panel.reset();
  $('#searchForm').reset();
  $('#customRange').classList.add('d-none');
  applyFilters();
});

$$('.show-more').forEach((btn) => btn.addEventListener('click', () => {
  const hidden = btn.previousElementSibling.classList.toggle('d-none');
  btn.textContent = hidden ? '+ Show More' : '- Show Less';
}));

$('#sort').addEventListener('change', (e) => {
  const sorters = {
    date: (a, b) => a.dataset.start.localeCompare(b.dataset.start),
    latest: (a, b) => b.dataset.start.localeCompare(a.dataset.start),
    popular: (a, b) => b.dataset.attendees - a.dataset.attendees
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

// Doosre page se aaye filters (URL parameters) lagana
const params = new URLSearchParams(location.search);
['keyword', 'city', 'date'].forEach((key) => { $('#' + key).value = params.get(key) || ''; });
$$('input[name="industry"]').forEach((i) => {
  if (i.value === params.get('industry')) {
    i.checked = true;
    const more = i.closest('.more');
    if (more) more.nextElementSibling.click();
  }
});
if (location.search) applyFilters();
