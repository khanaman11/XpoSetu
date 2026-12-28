const all = (s) => document.querySelectorAll(s);
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Category filter
all('.t-chip').forEach((chip) => chip.addEventListener('click', () => {
  all('.t-chip').forEach((c) => c.classList.toggle('active', c === chip));
  all('.t-item').forEach((item) => {
    item.classList.toggle('d-none', chip.dataset.filter !== 'all' && item.dataset.cat !== chip.dataset.filter);
  });
}));

// Scroll par section fade-in aur numbers count-up
if ('IntersectionObserver' in window && !still) {
  const show = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.remove('hide'); show.unobserve(e.target); }
  }), { rootMargin: '0px 0px -40px 0px' });
  all('.reveal').forEach((el) => {
    if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add('hide'); show.observe(el); }
  });

  all('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count), start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / 1200, 1);
      el.textContent = Math.round(end * p).toLocaleString('en-US') + el.dataset.suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

// Conference countdown
const countdown = document.getElementById('countdown');
if (countdown) {
  const target = new Date(countdown.dataset.date).getTime();
  const update = () => {
    const sec = Math.max(0, Math.floor((target - Date.now()) / 1000));
    const values = { d: Math.floor(sec / 86400), h: Math.floor(sec / 3600) % 24, m: Math.floor(sec / 60) % 60, s: sec % 60 };
    Object.keys(values).forEach((k) => { countdown.querySelector(`[data-u="${k}"]`).textContent = values[k]; });
  };
  update();
  setInterval(update, 1000);
}

// Stall selection
const picked = document.getElementById('picked');
if (picked) {
  all('.stall:not(.booked)').forEach((stall) => stall.addEventListener('click', () => {
    stall.setAttribute('aria-pressed', stall.getAttribute('aria-pressed') !== 'true');
    const chosen = [...all('.stall[aria-pressed="true"]')];
    picked.innerHTML = chosen.length
      ? chosen.map((s) => `<li><strong>${s.dataset.id}</strong> · ${s.dataset.size} · ${s.dataset.type}</li>`).join('')
      : '<li>Map se stall chunein.</li>';
    document.getElementById('stallCount').textContent = chosen.length;
    document.getElementById('stallMsg').textContent = '';
  }));
  // Backend judne tak enquiry kahin nahi jaati
  document.getElementById('enquire').addEventListener('click', () => {
    document.getElementById('stallMsg').textContent = document.querySelector('.stall[aria-pressed="true"]')
      ? 'Enquiry system abhi chalu nahi hai. Kuch bheja nahi gaya.'
      : 'Pehle koi stall chunein.';
  });
}

document.getElementById('headerSearch').addEventListener('click', () => { location.href = 'exhibitions.html'; });
