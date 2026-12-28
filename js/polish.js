// Sabhi pages ke common effects aur chhote features
(() => {
  const header = document.querySelector('.site-header');
  const top = document.createElement('button');
  top.type = 'button';
  top.className = 'to-top';
  top.setAttribute('aria-label', 'Back to top');
  top.innerHTML = '<i class="bi bi-arrow-up"></i>';
  top.addEventListener('click', () => window.scrollTo({ top: 0 }));
  document.body.appendChild(top);
  const onScroll = () => {
    header.classList.toggle('scrolled', window.scrollY > 10);
    top.classList.toggle('show', window.scrollY > 500);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Jin links ka URL abhi nahi mila
  let timer;
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-soon]')) return;
    e.preventDefault();
    document.querySelector('.toast-soon')?.remove();
    const toast = document.createElement('div');
    toast.className = 'toast-soon';
    toast.setAttribute('role', 'status');
    toast.textContent = 'Ye link jald aayega.';
    document.body.appendChild(toast);
    clearTimeout(timer);
    timer = setTimeout(() => toast.remove(), 2200);
  });

  // Scroll par sections smoothly dikhna
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const seen = new IntersectionObserver((list) => list.forEach((x) => {
      if (x.isIntersecting) { x.target.classList.replace('rise', 'risen'); seen.unobserve(x.target); }
    }));
    document.querySelectorAll('main section:not(.reveal), main .cta:not(.reveal)').forEach((el) => {
      if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add('rise'); seen.observe(el); }
    });
  }

  const params = new URLSearchParams(location.search);
  const byId = (id) => document.getElementById(id);

  // Event details page
  if (byId('dName') && params.get('name')) {
    byId('dName').textContent = params.get('name');
    byId('dDate').textContent = params.get('date') || 'Date to be announced';
    byId('dVenue').textContent = params.get('venue') || 'Venue to be announced';
    byId('dReg').href = 'register-attend.html?' + new URLSearchParams({ event: params.get('name') });
    document.title = params.get('name') + ' | XpoSetu';
  }

  // Register page par event pehle se chuna hua
  const event = byId('f_event');
  if (event && params.get('event')) {
    event.add(new Option(params.get('event'), params.get('event'), true, true));
    event.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // Contact page par topic aur company pehle se bhare hue
  if (byId('message') && params.get('company')) {
    byId('message').value = `I would like to connect with ${params.get('company')}.`;
    byId('message').dispatchEvent(new Event('input'));
    const topic = document.querySelector(`input[name="topic"][value="${CSS.escape(params.get('topic') || '')}"]`);
    if (topic) topic.checked = true;
  }

  // Resources page ka article popup (blogs page par pages.js karta hai)
  const reader = byId('reader');
  if (reader && !document.querySelector('.read')) {
    reader.addEventListener('show.bs.modal', (e) => {
      byId('readerTitle').textContent = e.relatedTarget.querySelector('h3').textContent;
      byId('readerBody').replaceChildren(e.relatedTarget.querySelector('template').content.cloneNode(true));
    });
  }
})();
