const $ = (s) => document.querySelector(s);
const items = [...document.querySelectorAll('.ind-col')];

// Keyword se industry cards aur chips filter hote hain
function filterIndustries() {
  const q = $('#keyword').value.trim().toLowerCase();
  let shown = 0;
  items.forEach((el) => {
    const ok = !q || el.textContent.toLowerCase().includes(q);
    el.classList.toggle('d-none', !ok);
    if (ok) shown++;
  });
  $('#noResult').classList.toggle('d-none', shown > 0);
}

$('#keyword').addEventListener('input', filterIndustries);

// Location ya date chuni ho to events page par le jata hai
$('#searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const city = $('#city').value;
  const date = $('#date').value;
  if (city || date) {
    const params = new URLSearchParams({ keyword: $('#keyword').value.trim(), city, date });
    location.href = 'exhibitions.html?' + params;
  } else {
    filterIndustries();
  }
});

$('#headerSearch').addEventListener('click', () => {
  $('#keyword').focus();
  $('#keyword').scrollIntoView({ behavior: 'smooth', block: 'center' });
});
