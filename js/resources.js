const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const posts = $$('.post');
const message = $('#message');
let category = '';

// Search aur category dono se articles filter hote hain
function filterPosts() {
  const keyword = $('#keyword').value.trim().toLowerCase();
  let shown = 0;
  posts.forEach((p) => {
    const ok = (!keyword || p.textContent.toLowerCase().includes(keyword)) &&
      (!category || p.dataset.cat === category);
    // columns wale cards mein poora column chhupana hai
    const target = p.classList.contains('dl-card') ? p.parentElement : p;
    target.classList.toggle('d-none', !ok);
    if (ok) shown++;
  });
  $('#noResult').classList.toggle('d-none', shown > 0);
}

$('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); filterPosts(); });
$('#keyword').addEventListener('input', filterPosts);

$$('.cat').forEach((btn) => btn.addEventListener('click', () => {
  category = category === btn.dataset.cat ? '' : btn.dataset.cat;
  $$('.cat').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === category));
  filterPosts();
}));

$('#viewAll')?.addEventListener('click', (e) => {
  e.preventDefault();
  category = '';
  $('#keyword').value = '';
  $$('.cat').forEach((b) => b.setAttribute('aria-pressed', 'false'));
  filterPosts();
});

// data-file mein PDF ka path daalne par download hoga
$$('.download').forEach((btn) => btn.addEventListener('click', () => {
  if (btn.dataset.file) {
    const link = document.createElement('a');
    link.href = btn.dataset.file;
    link.download = '';
    link.click();
  } else {
    message.textContent = 'Ye file jald hi upload hogi.';
    message.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}));

// Backend/API judne tak email kahin save nahi hota
$('#subscribeForm').addEventListener('submit', (e) => {
  e.preventDefault();
  $('#subscribeMsg').textContent = 'Subscription abhi chalu nahi hai.';
});

$('#headerSearch').addEventListener('click', () => {
  $('#keyword').focus();
  $('#keyword').scrollIntoView({ behavior: 'smooth', block: 'center' });
});
