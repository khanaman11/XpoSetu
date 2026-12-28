// Dropdown pages ke interactive features (backend judne tak koi data bheja nahi jaata)
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rupees = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

  // Card search + category filter saath mein
  const search = $('#liveSearch');
  if (search) {
    const run = () => {
      const q = search.value.trim().toLowerCase();
      const cat = $('.t-chip.active')?.dataset.filter || 'all';
      let shown = 0;
      $$('.t-item').forEach((el) => {
        const ok = (cat === 'all' || el.dataset.cat === cat) && el.textContent.toLowerCase().includes(q);
        el.classList.toggle('d-none', !ok);
        if (ok) shown++;
      });
      $('#empty').classList.toggle('d-none', shown > 0);
    };
    search.addEventListener('input', run);
    $$('.t-chip').forEach((c) => c.addEventListener('click', run));
  }

  // FAQ search
  $('#faqSearch')?.addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    $$('#faq .accordion-item').forEach((i) => i.classList.toggle('d-none', !i.textContent.toLowerCase().includes(q)));
  });

  // Simple forms
  $$('.demo-form').forEach((f) => f.addEventListener('submit', (e) => {
    e.preventDefault();
    $('.auth-msg', f).textContent = f.dataset.msg;
  }));

  // Multi-step form + live preview
  $$('.wizard').forEach((form) => {
    const panes = $$('.pane', form), dots = $$('.dots li', form), msg = $('.auth-msg', form);
    let now = 0;
    const valid = () => {
      const bad = $$('input,select,textarea', panes[now]).find((f) => !f.checkValidity());
      if (bad) bad.reportValidity();
      return !bad;
    };
    const go = (n) => {
      now = n;
      panes.forEach((p, i) => p.classList.toggle('d-none', i !== n));
      dots.forEach((d, i) => d.classList.toggle('on', i <= n));
      msg.textContent = '';
    };
    $$('.next', form).forEach((b) => b.addEventListener('click', () => valid() && go(now + 1)));
    $$('.prev', form).forEach((b) => b.addEventListener('click', () => go(now - 1)));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (now < panes.length - 1) { if (valid()) go(now + 1); return; }
      if (valid()) msg.textContent = form.dataset.msg;
    });
    form.addEventListener('input', (e) => {
      $$(`[data-from="${e.target.name}"]`).forEach((el) => { el.textContent = e.target.value || el.dataset.empty; });
      const start = $('[data-start]', form), end = $('[data-end]', form);
      if (start && end) end.min = start.value;
    });
  });

  // Checklist progress (tick sirf isi browser mein yaad rehte hain)
  $$('.checklist').forEach((list) => {
    const key = 'xposetu-' + list.dataset.key, boxes = $$('input', list);
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(key)) || []; } catch (e) { /* storage band ho to skip */ }
    const update = () => {
      const done = boxes.filter((b) => b.checked);
      const pct = Math.round(done.length / boxes.length * 100);
      $('.pct', list).textContent = pct + '%';
      $('.progress-bar', list).style.width = pct + '%';
      try { localStorage.setItem(key, JSON.stringify(done.map((b) => b.dataset.i))); } catch (e) { /* skip */ }
    };
    boxes.forEach((b) => { b.checked = saved.includes(b.dataset.i); b.addEventListener('change', update); });
    update();
  });

  // ROI calculator
  if ($('#roi')) {
    const calc = () => {
      const v = (id) => Math.max(0, Number($('#' + id).value) || 0);
      const customers = v('leads') * Math.min(v('rate'), 100) / 100, revenue = customers * v('value'), cost = v('cost');
      $('#rCust').textContent = Math.round(customers);
      $('#rRev').textContent = rupees(revenue);
      $('#rCpl').textContent = v('leads') ? rupees(cost / v('leads')) : '–';
      $('#rRoi').textContent = cost ? Math.round((revenue - cost) / cost * 100) + '%' : '–';
    };
    $('#roi').addEventListener('input', calc);
    calc();
  }

  // Trip budget
  if ($('#budget')) {
    const calc = () => {
      const [travel, stay, nights, daily] = $$('.bud').map((i) => Math.max(0, Number(i.value) || 0));
      $('#bTotal').textContent = rupees(travel + stay * nights + daily * (nights + 1));
    };
    $('#budget').addEventListener('input', calc);
    calc();
  }

  // Promotion budget mix
  if ($('#planner')) {
    const calc = () => {
      const rows = $$('.mix'), total = rows.reduce((s, r) => s + Number($('input', r).value), 0);
      const budget = Math.max(0, Number($('#pb').value) || 0);
      rows.forEach((r) => {
        const share = total ? Number($('input', r).value) / total : 0;
        $('[data-amt]', r).textContent = rupees(budget * share);
        $('[data-pct]', r).textContent = Math.round(share * 100) + '%';
      });
    };
    $('#planner').addEventListener('input', calc);
    calc();
  }

  // Blog reader
  $('#reader')?.addEventListener('show.bs.modal', (e) => {
    const body = e.relatedTarget.closest('.t-card-body');
    $('#readerTitle').textContent = $('h3', body).textContent;
    $('#readerBody').replaceChildren($('template', body).content.cloneNode(true));
  });
})();
