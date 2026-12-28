(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const seed = window.XPO_SEED;
  const KEY = 'xposetu-content', PASS = 'xposetu-admin-pass';
  const empty = () => ({ updated: 0, pages: {}, cards: {}, settings: {} });
  const copy = (o) => JSON.parse(JSON.stringify(o));
  // DOM helper: text hamesha textContent se lagta hai
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
    });
    n.append(...kids.flat().filter((c) => c != null && c !== false));
    return n;
  };
  const icon = (i) => el('i', { class: 'bi ' + i });

  let memory = {};
  const store = {
    get(k) { try { return localStorage.getItem(k) ?? memory[k] ?? null; } catch (e) { return memory[k] ?? null; } },
    set(k, v) { localStorage.setItem(k, v); memory[k] = v; },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* skip */ } delete memory[k]; }
  };
  const published = () => Object.assign(empty(), window.XPO_CONTENT || {});
  let data = published();
  try {
    const d = JSON.parse(store.get(KEY));
    if (d && d.updated > data.updated) data = Object.assign(empty(), d);
  } catch (e) { /* kharab draft ignore */ }
  const dirty = () => data.updated > published().updated;

  let noteTimer;
  function note(msg) {
    const n = $('#note');
    n.textContent = msg;
    n.classList.add('show');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => n.classList.remove('show'), 3200);
  }
  // fail hone par purani state wapas, taaki screen aur storage same rahein
  function commit(change, msg = 'Saved') {
    const before = JSON.stringify(data);
    change();
    data.updated = Date.now();
    try { store.set(KEY, JSON.stringify(data)); } catch (e) {
      data = JSON.parse(before);
      note('Save nahi hua: browser storage bhar gaya. Chhoti photo ya image URL use karein.');
      return false;
    }
    note(msg);
    render();
    return true;
  }

  const src = (u) => !u ? '' : /^(https?:|data:)/.test(u) ? u : '../' + u;
  const cardsOf = (page) => data.cards[page] || seed[page].cards;
  const groups = {
    events: { title: 'Events', icon: 'bi-calendar-event', noun: 'event', types: ['t-card', 'event-card', 'visit-card'], skip: ['blogs.html', 'venues.html', 'success-stories.html', 'industry-reports.html'] },
    exhibitors: { title: 'Exhibitors', icon: 'bi-shop', noun: 'exhibitor', only: ['exhibitors.html'] },
    industries: { title: 'Industries', icon: 'bi-buildings', noun: 'industry', only: ['industries.html'] },
    venues: { title: 'Venues', icon: 'bi-geo-alt', noun: 'venue', only: ['venues.html'] },
    content: { title: 'Blogs & Stories', icon: 'bi-journal-text', noun: 'item', only: ['blogs.html', 'success-stories.html', 'industry-reports.html'] }
  };
  const pagesOf = (g) => g.only || Object.keys(seed).filter((p) => seed[p].cards.length && g.types.includes(seed[p].cards[0].type) && !g.skip.includes(p));
  const countOf = (g) => pagesOf(g).reduce((s, p) => s + cardsOf(p).length, 0);

  /* ---------- editor modal ---------- */
  let onSave;
  const modal = () => bootstrap.Modal.getOrCreateInstance($('#editor'));
  function field(f) {
    const id = 'f_' + f.name, wide = f.wide ? 'col-12' : 'col-md-6';
    if (f.type === 'image') return imageField(f);
    let input;
    if (f.type === 'area') input = el('textarea', { class: 'form-control', id, rows: f.rows || 3 });
    else if (f.type === 'select') input = el('select', { class: 'form-select', id }, f.options.map((o) => el('option', { value: o.v }, o.t)));
    else input = el('input', { class: 'form-control', id, type: f.type || 'text' });
    input.value = f.value ?? '';
    if (f.required) input.required = true;
    return el('div', { class: wide }, el('label', { class: 'form-label', for: id }, f.label), input, f.help && el('div', { class: 'form-text' }, f.help));
  }
  function imageField(f) {
    const url = el('input', { class: 'form-control mb-2', id: 'f_' + f.name, placeholder: 'https://... (image URL)' });
    const img = el('img', { class: 'prev-img mb-2', alt: 'Image preview' });
    const show = () => { img.classList.toggle('d-none', !url.value); if (url.value) img.src = src(url.value); };
    url.value = f.value || '';
    url.addEventListener('input', show);
    const file = el('input', { class: 'form-control', type: 'file', accept: 'image/*', 'aria-label': 'Upload image' });
    file.addEventListener('change', () => {
      const chosen = file.files[0];
      if (!chosen) return;
      const pic = new Image();
      pic.onload = () => {
        const scale = Math.min(1, 1000 / pic.width);
        const c = el('canvas');
        c.width = pic.width * scale; c.height = pic.height * scale;
        c.getContext('2d').drawImage(pic, 0, 0, c.width, c.height);
        url.value = c.toDataURL('image/jpeg', 0.72);
        URL.revokeObjectURL(pic.src);
        show();
      };
      pic.onerror = () => note('Ye file image ki tarah khul nahi rahi');
      pic.src = URL.createObjectURL(chosen);
    });
    show();
    return el('div', { class: 'col-12' }, el('label', { class: 'form-label', for: 'f_' + f.name }, f.label), img, url, file);
  }
  function openEditor(title, fields, save) {
    $('#edTitle').textContent = title;
    $('#edBody').replaceChildren(...fields.map(field));
    onSave = () => save((name) => $('#f_' + name)?.value.trim() ?? '');
    modal().show();
  }
  $('#edForm').addEventListener('submit', (e) => { e.preventDefault(); if (onSave() !== false) modal().hide(); });

  /* ---------- cards ---------- */
  const unique = (page, key) => [...new Set(seed[page].cards.flatMap((c) => (c.data[key] || '').split('|')).filter(Boolean))].map((v) => ({ v, t: v }));
  const lines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
  const human = (d) => new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  function editCard(page, index) {
    const list = copy(cardsOf(page)), isNew = index == null;
    const base = list[0] || seed[page].cards[0];
    const card = isNew ? { ...copy(base), title: '', hidden: false, lines: base.lines.map(() => ''), article: base.article && [] } : list[index];
    const fields = [{ name: 'title', label: 'Name / Title', value: card.title, required: true, wide: true }];
    const d = card.data, type = card.type;
    if (type === 'event-card') {
      fields.push(
        { name: 'start', label: 'Start date', type: 'date', value: d.start, required: true },
        { name: 'end', label: 'End date', type: 'date', value: d.end, required: true },
        { name: 'venue', label: 'Venue', value: card.lines[1], required: true },
        { name: 'city', label: 'City (filter)', type: 'select', value: d.city, options: unique(page, 'city') },
        { name: 'industry', label: 'Industry (filter)', type: 'select', value: d.industry, options: unique(page, 'industry') },
        { name: 'attendees', label: 'Expected attendees', type: 'number', value: d.attendees });
    } else {
      fields.push({ name: 'lines', label: 'Details (har line alag)', type: 'area', value: card.lines.join('\n'), wide: true,
        help: type === 'ex-card' ? 'Pehli line: industry, doosri line: booth number' : 'Jaise date, venue ya chhota description' });
      if (d.cat !== undefined && seed[page].cats.length) fields.push({ name: 'cat', label: 'Filter category', type: 'select', value: d.cat, options: seed[page].cats });
      if (type === 'ex-card') fields.push(
        { name: 'industry', label: 'Industry (filter)', type: 'select', value: d.industry, options: unique(page, 'industry') },
        { name: 'city', label: 'City (filter)', type: 'select', value: (d.city || '').split('|')[0], options: unique(page, 'city') });
    }
    if (card.badge !== null) fields.push({ name: 'badge', label: 'Badge label', value: card.badge });
    if (card.tags) fields.push({ name: 'tags', label: 'Tags (comma se alag)', value: card.tags.join(', ') });
    if (card.article) fields.push({ name: 'article', label: 'Article ke points (har line alag)', type: 'area', rows: 6, value: card.article.join('\n'), wide: true });
    fields.push({ name: 'image', label: 'Photo (URL daalein ya upload karein)', type: 'image', value: card.image });

    openEditor(`${isNew ? 'Naya add karein' : 'Edit'} · ${seed[page].name}`, fields, (v) => {
      if (type === 'event-card' && v('end') < v('start')) { note('End date, start date se pehle nahi ho sakti'); return false; }
      card.title = v('title');
      card.image = v('image');
      if (type === 'event-card') {
        card.lines = [`${human(v('start'))} – ${human(v('end'))}, ${v('end').slice(0, 4)}`, v('venue')];
        Object.assign(d, { start: v('start'), end: v('end'), city: v('city'), industry: v('industry'), attendees: v('attendees') || '0' });
        card.tags = card.tags && lines(v('tags').replace(/,/g, '\n'));
      } else {
        card.lines = lines(v('lines'));
        if ($('#f_cat')) d.cat = v('cat');
        if (type === 'ex-card') { d.industry = v('industry'); if (v('city') !== (d.city || '').split('|')[0]) d.city = v('city'); }
        if (card.tags) card.tags = lines(v('tags').replace(/,/g, '\n'));
      }
      if (card.badge !== null) card.badge = v('badge');
      if (card.article) card.article = lines(v('article'));
      if (isNew) list.push(card);
      return commit(() => { data.cards[page] = list; });
    });
  }
  function changeCards(page, fn, msg) {
    const list = copy(cardsOf(page));
    fn(list);
    commit(() => { data.cards[page] = list; }, msg);
  }

  const picked = {};
  let query = '';
  function cardsView(key) {
    const g = groups[key], pages = pagesOf(g);
    const page = picked[key] && pages.includes(picked[key]) ? picked[key] : pages[0];
    const listBox = el('div');
    const btn = (i, label, fn, off, cls = 'btn-light') => el('button', { type: 'button', class: 'btn ' + cls, title: label, 'aria-label': label, onclick: fn, disabled: off }, icon(i));
    const draw = () => {
      const all = cardsOf(page);
      const rows = all.map((c, i) => [c, i]).filter(([c]) => (c.title + c.lines.join(' ')).toLowerCase().includes(query.toLowerCase()));
      listBox.replaceChildren(...rows.map(([c, i]) => {
        const thumb = el('div', { class: 'thumb' });
        if (c.image) thumb.style.backgroundImage = `url("${src(c.image).replace(/"/g, '%22')}")`;
        return el('div', { class: 'row-item' + (c.hidden ? ' off' : '') }, thumb,
          el('div', { class: 'info' }, el('h3', {}, c.title), el('p', {}, (c.hidden ? 'Hidden · ' : '') + c.lines.join(' · '))),
          el('div', { class: 'acts' },
            btn('bi-arrow-up', 'Upar le jayein', () => changeCards(page, (l) => l.splice(i - 1, 0, ...l.splice(i, 1))), i === 0 || !!query),
            btn('bi-arrow-down', 'Neeche le jayein', () => changeCards(page, (l) => l.splice(i + 1, 0, ...l.splice(i, 1))), i === all.length - 1 || !!query),
            btn(c.hidden ? 'bi-eye-slash' : 'bi-eye', c.hidden ? 'Website par dikhayein' : 'Website se chhupayein', () => changeCards(page, (l) => { l[i].hidden = !l[i].hidden; })),
            btn('bi-copy', 'Duplicate', () => changeCards(page, (l) => l.splice(i + 1, 0, { ...copy(l[i]), title: l[i].title + ' (copy)' }), 'Copy ban gayi')),
            btn('bi-pencil', 'Edit', () => editCard(page, i)),
            btn('bi-trash', 'Delete', () => {
              if (all.length === 1) return note('Aakhri item delete nahi hota, use hide kar dein');
              if (confirm(`"${c.title}" delete karein?`)) changeCards(page, (l) => l.splice(i, 1), 'Delete ho gaya');
            }, false, 'btn-outline-danger')));
      }));
      if (!rows.length) listBox.replaceChildren(el('p', { class: 'text-muted m-0' }, 'Kuch nahi mila.'));
    };
    const select = el('select', { class: 'form-select', 'aria-label': 'Page chunein', onchange: (e) => { picked[key] = e.target.value; query = ''; render(); } },
      pages.map((p) => el('option', { value: p }, `${seed[p].name} (${cardsOf(p).length})`)));
    select.value = page;
    const search = el('input', { class: 'form-control', type: 'search', placeholder: 'Search...', 'aria-label': 'Search', value: query, oninput: (e) => { query = e.target.value; draw(); } });
    draw();
    return [
      el('div', { class: 'tools' }, pages.length > 1 && select, search,
        el('a', { class: 'btn btn-light', href: '../' + page, target: '_blank' }, icon('bi-box-arrow-up-right'), ' Page dekhein'),
        el('button', { type: 'button', class: 'btn btn-brand ms-auto', onclick: () => editCard(page, null) }, icon('bi-plus-lg'), ' Add ' + g.noun)),
      key === 'events' && el('p', { class: 'text-muted small' }, 'Har page ki list alag hai. Ek event do pages par dikhana ho to dono par add karein.'),
      el('div', { class: 'box' }, listBox)
    ];
  }

  /* ---------- page headings ---------- */
  function editPage(page) {
    const base = seed[page].hero, now = { ...base, ...data.pages[page] };
    openEditor('Page heading · ' + seed[page].name, [
      { name: 'title', label: 'Heading', type: 'area', rows: 2, value: now.title, wide: true, required: true, help: '*star* ke beech ka hissa highlight hota hai. Enter se nayi line.' },
      { name: 'text', label: 'Description', type: 'area', value: now.text, wide: true },
      { name: 'image', label: 'Hero photo', type: 'image', value: now.image }
    ], (v) => {
      const changed = {};
      ['title', 'text', 'image'].forEach((k) => { if (v(k) && v(k) !== base[k]) changed[k] = v(k); });
      return commit(() => { if (Object.keys(changed).length) data.pages[page] = changed; else delete data.pages[page]; });
    });
  }
  function pagesView() {
    const box = el('div', { class: 'box' });
    const draw = (q = '') => box.replaceChildren(...Object.keys(seed).filter((p) => seed[p].hero && (seed[p].name + p).toLowerCase().includes(q.toLowerCase())).map((p) => {
      const now = { ...seed[p].hero, ...data.pages[p] };
      const thumb = el('div', { class: 'thumb' });
      if (now.image) thumb.style.backgroundImage = `url("${src(now.image).replace(/"/g, '%22')}")`;
      return el('div', { class: 'row-item' }, thumb,
        el('div', { class: 'info' }, el('h3', {}, seed[p].name, data.pages[p] ? el('span', { class: 'badge text-bg-warning ms-2' }, 'Edited') : null), el('p', {}, now.title.replace(/[*\n]+/g, ' '))),
        el('div', { class: 'acts' },
          el('a', { class: 'btn btn-light', href: '../' + p, target: '_blank', 'aria-label': 'Page dekhein' }, icon('bi-box-arrow-up-right')),
          data.pages[p] && el('button', { type: 'button', class: 'btn btn-light', title: 'Original wapas', 'aria-label': 'Original wapas', onclick: () => commit(() => { delete data.pages[p]; }, 'Original wapas aa gaya') }, icon('bi-arrow-counterclockwise')),
          el('button', { type: 'button', class: 'btn btn-light', onclick: () => editPage(p) }, icon('bi-pencil'), ' Edit')));
    }));
    draw();
    return [el('div', { class: 'tools' }, el('input', { class: 'form-control', type: 'search', placeholder: 'Page search karein...', 'aria-label': 'Search pages', oninput: (e) => draw(e.target.value) })), box];
  }

  /* ---------- settings ---------- */
  const settingsFields = [
    ['email', 'Official email', 'email'], ['phone', 'Contact number', 'tel'], ['address', 'Office address'], ['hours', 'Working hours'],
    ['linkedin', 'LinkedIn link', 'url'], ['instagram', 'Instagram link', 'url'], ['youtube', 'YouTube link', 'url'], ['facebook', 'Facebook link', 'url'], ['x', 'X (Twitter) link', 'url'],
    ['announcement', 'Announcement bar (har page ke upar, khali = band)']
  ];
  function settingsView() {
    const form = el('form', { class: 'box', onsubmit: (e) => {
      e.preventDefault();
      const next = {};
      settingsFields.forEach(([k]) => { const v = $('#s_' + k).value.trim(); if (v) next[k] = v; });
      commit(() => { data.settings = next; }, 'Settings save ho gayi');
    } },
      el('h2', {}, 'Contact, social aur announcement'),
      el('div', { class: 'row g-3' }, settingsFields.map(([k, label, type]) => el('div', { class: k === 'announcement' ? 'col-12' : 'col-md-6' },
        el('label', { class: 'form-label', for: 's_' + k }, label),
        el('input', { class: 'form-control', id: 's_' + k, type: type || 'text', value: data.settings[k] || '' })))),
      el('button', { class: 'btn btn-brand mt-3' }, 'Save Settings'));
    return [form, el('div', { class: 'box mt-3' }, el('h2', {}, 'Password'), el('p', { class: 'text-muted' }, 'Panel ka password badalne ke liye purana hata kar naya banayein.'),
      el('button', { type: 'button', class: 'btn btn-light', onclick: () => { store.del(PASS); sessionStorage.removeItem('xpo-open'); location.reload(); } }, 'Change password'))];
  }

  /* ---------- inbox, publish, dashboard ---------- */
  const inboxView = () => [el('div', { class: 'box text-center py-5' },
    el('div', { class: 'display-4 text-secondary' }, icon('bi-inbox')),
    el('h2', { class: 'mt-3' }, 'Enquiries aur registrations abhi yahan nahi aate'),
    el('p', { class: 'text-muted mx-auto', style: 'max-width:520px' }, 'Website ke forms ka data jama karne ke liye server aur database (backend) chahiye. Backend judne par visitor registrations, stall bookings aur contact messages yahan dikhenge.'))];

  function download() {
    const out = copy(data);
    out.updated = data.updated || Date.now();
    const blob = new Blob(['window.XPO_CONTENT = ' + JSON.stringify(out).replace(/</g, '\\u003c') + ';\n'], { type: 'text/javascript' });
    const a = el('a', { href: URL.createObjectURL(blob), download: 'content.js' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    note('content.js download ho gayi');
  }
  function publishView() {
    const file = el('input', { class: 'form-control', type: 'file', accept: '.js', 'aria-label': 'Backup file', style: 'max-width:340px' });
    file.addEventListener('change', async () => {
      try {
        const text = await file.files[0].text();
        const next = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
        if (!next.cards || !next.pages || !next.settings) throw new Error('format');
        commit(() => { data = next; }, 'Backup load ho gaya');
      } catch (e) { note('Ye sahi content.js file nahi hai'); }
    });
    return [
      el('div', { class: 'box mb-3' }, el('h2', {}, 'Changes website par live karein'),
        el('ol', {}, el('li', {}, 'Neeche button se content.js download karein.'), el('li', {}, 'Website ke data folder mein purani content.js ko is file se replace karein (hosting par bhi).'), el('li', {}, 'Website refresh karein. Ab sab visitors ko naya content dikhega.')),
        el('button', { type: 'button', class: 'btn btn-brand', onclick: download }, icon('bi-download'), ' Download content.js')),
      el('div', { class: 'box mb-3' }, el('h2', {}, 'Backup load karein'), el('p', { class: 'text-muted' }, 'Pehle download ki hui content.js se content wapas laayein.'), file),
      el('div', { class: 'box' }, el('h2', {}, 'Unpublished changes hatayein'), el('p', { class: 'text-muted' }, 'Panel wapas published content par aa jayega.'),
        el('button', { type: 'button', class: 'btn btn-outline-danger', disabled: !dirty(), onclick: () => {
          if (!confirm('Saare unpublished changes hata dein?')) return;
          store.del(KEY); data = published(); render(); note('Changes hata diye');
        } }, 'Discard changes'))
    ];
  }
  function dashboardView() {
    const stat = (hash, i, n, label) => el('div', { class: 'col-6 col-xl-3' }, el('a', { class: 'box stat', href: hash }, icon(i), el('div', {}, el('strong', {}, String(n)), el('span', {}, label))));
    const events = pagesOf(groups.events).map((p) => [seed[p].name, cardsOf(p).filter((c) => !c.hidden).length]).sort((a, b) => b[1] - a[1]);
    const max = Math.max(1, ...events.map((e) => e[1]));
    const s = data.settings;
    const todo = [
      [s.email && s.phone && s.address && s.hours, 'Contact details bharein', '#settings'],
      [s.linkedin || s.instagram || s.youtube || s.facebook || s.x, 'Social media links daalein', '#settings'],
      [!dirty(), 'Changes publish karein', '#publish']
    ];
    return [
      el('div', { class: 'hello mb-3' }, el('h2', {}, 'Namaste, Admin 👋'), el('p', {}, 'Yahan se website ke events, exhibitors, pages aur contact details manage karein.')),
      el('div', { class: 'row g-3 mb-3' },
        stat('#events', 'bi-calendar-event', countOf(groups.events), 'Event listings'),
        stat('#exhibitors', 'bi-shop', countOf(groups.exhibitors), 'Exhibitors'),
        stat('#venues', 'bi-geo-alt', countOf(groups.venues), 'Venues'),
        stat('#pages', 'bi-file-earmark-richtext', Object.keys(seed).length, 'Website pages')),
      el('div', { class: 'row g-3' },
        el('div', { class: 'col-lg-7' }, el('div', { class: 'box h-100' }, el('h2', {}, 'Har page par event listings'),
          events.map(([name, n]) => { const fill = el('i'); fill.style.width = (n / max * 100) + '%'; return el('div', { class: 'bar' }, el('span', {}, name), el('div', {}, fill), el('b', {}, String(n))); }))),
        el('div', { class: 'col-lg-5' }, el('div', { class: 'box h-100' }, el('h2', {}, 'Client delivery checklist'),
          el('ul', { class: 'list-unstyled todo m-0' }, todo.map(([done, text, hash]) => el('li', {}, icon(done ? 'bi-check-circle-fill text-success' : 'bi-circle text-secondary'), el('a', { href: hash, class: 'text-decoration-none text-reset' }, text)))))))
    ];
  }

  /* ---------- router ---------- */
  const views = {
    dashboard: ['Dashboard', 'bi-grid-1x2', dashboardView],
    ...Object.fromEntries(Object.entries(groups).map(([k, g]) => [k, [g.title, g.icon, () => cardsView(k)]])),
    pages: ['Page Headings', 'bi-file-earmark-richtext', pagesView],
    inbox: ['Enquiries', 'bi-inbox', inboxView],
    settings: ['Settings', 'bi-gear', settingsView],
    publish: ['Publish', 'bi-cloud-upload', publishView]
  };
  let current;
  function render() {
    const key = views[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard';
    if (key !== current) { query = ''; window.scrollTo(0, 0); }
    current = key;
    const [title, , view] = views[key];
    $('#title').textContent = title;
    $('#state').textContent = dirty() ? 'Unpublished changes' : 'Published';
    $('#state').className = 'state ' + (dirty() ? 'draft' : 'live');
    $('#nav').replaceChildren(...Object.entries(views).flatMap(([k, [t, i]]) => [
      k === 'events' ? el('h6', {}, 'Content') : k === 'inbox' ? el('h6', {}, 'System') : null,
      el('a', { href: '#' + k, class: k === key ? 'active' : '', onclick: () => bootstrap.Offcanvas.getInstance($('#side'))?.hide() }, icon(i), t)
    ]).filter(Boolean));
    $('#view').replaceChildren(...view().filter(Boolean));
  }

  /* ---------- lock screen ---------- */
  const hash = async (t) => {
    if (!crypto.subtle) return btoa(unescape(encodeURIComponent(t)));
    return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
  };
  function start() {
    $('#lock').classList.add('d-none');
    $('#app').classList.remove('d-none');
    window.addEventListener('hashchange', render);
    render();
  }
  $('#logout').addEventListener('click', () => { sessionStorage.removeItem('xpo-open'); location.reload(); });
  const saved = store.get(PASS);
  if (sessionStorage.getItem('xpo-open') && saved) start();
  else {
    $('#lock').classList.remove('d-none');
    if (!saved) {
      $('#lockTitle').textContent = 'Password banayein';
      $('#lockText').textContent = 'Pehli baar: kam se kam 6 characters ka password rakhein.';
      $('#pass2').classList.remove('d-none');
      $('#pass2').required = true;
    }
    $('#lockForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const value = await hash($('#pass').value);
      if (!saved) {
        if ($('#pass').value !== $('#pass2').value) { $('#lockMsg').textContent = 'Dono password same nahi hain'; return; }
        store.set(PASS, value);
      } else if (value !== saved) { $('#lockMsg').textContent = 'Galat password'; return; }
      sessionStorage.setItem('xpo-open', '1');
      start();
    });
  }
})();
