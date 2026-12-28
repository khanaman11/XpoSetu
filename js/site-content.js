// Admin panel se banaya gaya content website par lagata hai.
// data/content.js = published content; isi browser ka draft (agar naya ho) preview mein dikhta hai.
(() => {
  const CARD = '.t-card, .event-card, .ex-card, .ind-card, .visit-card';
  const HERO = '.t-hero, .hero, .exh-hero, .res-hero, .c-hero, .d-hero, .auth-wrap';
  const $ = (s, r) => r.querySelector(s);
  const $$ = (s, r) => [...r.querySelectorAll(s)];
  const clean = (t) => (t || '').replace(/\s+/g, ' ').trim();
  const safeUrl = (u) => /^(https?:\/\/|data:image\/|images\/)/i.test(u || '') ? u : '';

  const cardsIn = (doc) => $$(CARD, doc).filter((c) => !c.closest('form, .modal, .wizard, .preview') && $('h3', c));
  const itemOf = (card) => card.closest('[class*="col-"], .t-item') || card;
  const lineNodes = (card) => $$('p, li', card).filter((n) => !n.closest('template'));
  const badgeOf = (card) => $('.t-cover span, .event-badge', card);

  function heroParts(doc) {
    const hero = $(HERO, doc);
    if (!hero) return null;
    const h = $('h1', hero) || $('h2', hero);
    const p = h && ($$('p', hero).find((x) => !x.closest('form, .auth-card, li') && clean(x.textContent).length > 20) || null);
    return { hero, h, p, img: $('.collage .c-main, .hero-image img, img', hero) };
  }
  // <em>/<span> wala highlight *aise* likha jata hai, nayi line = <br>
  const toMarkup = (el) => [...el.childNodes].map((n) => {
    if (n.nodeType === 3) return n.textContent.replace(/\s+/g, ' ');
    if (n.tagName === 'BR') return '\n';
    return (n.matches('em, span') ? '*' + clean(n.textContent) + '*' : n.textContent);
  }).join('').replace(/ *\n */g, '\n').trim();
  function fromMarkup(el, text) {
    const mark = $('em, span', el);
    el.textContent = '';
    text.split('\n').forEach((line, i) => {
      if (i) el.append(document.createElement('br'));
      line.split('*').forEach((part, j) => {
        if (!part) return;
        if (j % 2) {
          const m = mark ? mark.cloneNode(false) : document.createElement('em');
          m.textContent = part;
          el.append(m);
        } else el.append(part);
      });
    });
  }

  function extract(doc) {
    const out = { cards: [], cats: [], hero: null };
    const h = heroParts(doc);
    if (h && h.h) out.hero = { title: toMarkup(h.h), text: h.p ? clean(h.p.textContent) : '', image: h.img ? h.img.getAttribute('src') : '' };
    out.cats = $$('.t-chip[data-filter]', doc).filter((c) => c.dataset.filter !== 'all').map((c) => ({ v: c.dataset.filter, t: clean(c.textContent) }));
    cardsIn(doc).forEach((card, i) => {
      const item = itemOf(card), img = $('img', card), tpl = $('template', card), d = item.dataset;
      const data = {};
      ['cat', 'industry', 'city', 'start', 'end', 'attendees', 'event'].forEach((k) => { if (d[k] !== undefined) data[k] = d[k]; });
      out.cards.push({
        tpl: i,
        type: card.classList[0],
        title: clean($('h3', card).textContent),
        lines: lineNodes(card).map((n) => clean(n.textContent)),
        badge: badgeOf(card) ? clean(badgeOf(card).textContent) : null,
        image: img ? img.getAttribute('src') : '',
        tags: $('.tags', card) ? $$('.tags span', card).map((s) => clean(s.textContent)) : null,
        article: tpl ? $$('li, p', tpl.content).map((n) => clean(n.textContent)) : null,
        data,
        hidden: false
      });
    });
    return out;
  }

  function setLine(node, text) {
    const icon = node.querySelector(':scope > i');
    const bold = node.querySelector(':scope > b');
    node.textContent = '';
    const cut = text.indexOf(':');
    if (bold && cut > 0) {
      const b = document.createElement('b');
      b.textContent = text.slice(0, cut + 1);
      node.append(b, text.slice(cut + 1));
    } else if (icon) node.append(icon, ' ' + text);
    else node.textContent = text;
  }

  function setImage(img, url) {
    img.removeAttribute('data-fallback');
    img.removeAttribute('onerror');
    img.src = url;
  }

  function fillCard(item, e, order) {
    const card = item.matches(CARD) ? item : $(CARD, item);
    $('h3', card).textContent = e.title;
    let nodes = lineNodes(card);
    while (nodes.length && nodes.length < e.lines.length) {
      const last = nodes[nodes.length - 1], copy = last.cloneNode(true);
      last.after(copy);
      nodes.push(copy);
    }
    nodes.forEach((n, i) => { if (i < e.lines.length && e.lines[i]) setLine(n, e.lines[i]); else n.remove(); });
    const badge = badgeOf(card);
    if (badge && e.badge !== null) { badge.textContent = e.badge; badge.classList.toggle('d-none', !e.badge); }
    if (e.tags && $('.tags', card)) {
      $('.tags', card).replaceChildren(...e.tags.map((t) => Object.assign(document.createElement('span'), { textContent: t })));
    }
    const tpl = $('template', card);
    if (tpl && e.article) {
      const ul = document.createElement('ul');
      e.article.forEach((t) => ul.append(Object.assign(document.createElement('li'), { textContent: t })));
      tpl.content.replaceChildren(ul);
    }
    const url = safeUrl(e.image);
    const banner = $('.visit-banner', card);
    if (banner) {
      banner.textContent = e.title.toUpperCase();
      if (url) banner.style.backgroundImage = `linear-gradient(rgba(11,26,51,.45),rgba(11,26,51,.78)),url("${url.replace(/"/g, '%22')}")`;
    } else if (url) {
      let img = $('img', card);
      const cover = $('.t-cover', card);
      if (!img && cover) { img = document.createElement('img'); img.alt = ''; cover.prepend(img); }
      if (img) { setImage(img, url); if (img.alt) img.alt = e.title; }
    }
    Object.entries(e.data || {}).forEach(([k, v]) => { item.dataset[k] = v; });
    if (item.dataset.order !== undefined) item.dataset.order = order;
    if (item.dataset.name !== undefined) item.dataset.name = e.title;
    if (item.dataset.text !== undefined) item.dataset.text = e.title;
    // buttons ke links naye naam ke saath
    $$('a[href]', card).forEach((a) => {
      const [page, query] = a.getAttribute('href').split('?');
      const q = new URLSearchParams(query || '');
      if (page === 'register-attend.html' && q.has('event')) q.set('event', e.title);
      else if (page === 'contact.html' && q.has('company')) q.set('company', e.title);
      else if (page === 'event-details.html') {
        q.set('name', e.title);
        q.set('date', e.lines[0] || '');
        q.set('venue', e.lines[1] || '');
      } else if (/google\.com\/maps/.test(page)) q.set('query', e.title);
      else return;
      a.setAttribute('href', page + '?' + q);
    });
  }

  function applyCards(list) {
    const items = cardsIn(document).map(itemOf);
    if (!items.length) return;
    const parent = items[0].parentNode, after = items[items.length - 1].nextSibling;
    const templates = items.map((el) => el.cloneNode(true));
    items.forEach((el) => el.remove());
    list.filter((e) => !e.hidden).forEach((e, i) => {
      const node = (templates[e.tpl] || templates[0]).cloneNode(true);
      fillCard(node, e, i);
      parent.insertBefore(node, after && after.parentNode === parent ? after : null);
    });
    const count = document.getElementById('count');
    if (count && /^\(\d+ Results\)$/.test(count.textContent)) count.textContent = `(${list.filter((e) => !e.hidden).length} Results)`;
  }

  function applyHero(o) {
    const h = heroParts(document);
    if (!h) return;
    if (o.title && h.h) fromMarkup(h.h, o.title);
    if (o.text && h.p) h.p.textContent = o.text;
    const url = safeUrl(o.image);
    if (!url) return;
    if (h.img) setImage(h.img, url);
    else h.hero.style.background = `linear-gradient(100deg,rgba(15,35,66,.95) 30%,rgba(27,82,164,.7)),url("${url.replace(/"/g, '%22')}") center/cover`;
  }

  function applySettings(s) {
    const fields = { '[your official email]': s.email, '[your official number]': s.phone, '[your office address]': s.address, '[your working hours]': s.hours };
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      Object.entries(fields).forEach(([key, val]) => { if (val && n.textContent.includes(key)) n.textContent = n.textContent.replace(key, val); });
    }
    const social = { LinkedIn: s.linkedin, Instagram: s.instagram, YouTube: s.youtube, Facebook: s.facebook, X: s.x };
    $$('.social a', document).forEach((a) => {
      const url = social[a.getAttribute('aria-label')];
      if (!/^https?:\/\//i.test(url || '')) return;
      a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.removeAttribute('data-soon');
    });
    if (s.announcement) {
      const bar = document.createElement('div');
      bar.textContent = s.announcement;
      bar.style.cssText = 'background:#ffc928;color:#0f2342;text-align:center;font-weight:600;font-size:13px;padding:8px 16px';
      document.body.prepend(bar);
    }
  }

  window.XpoContent = { extract };
  if (window.XPO_NO_APPLY) return;

  let content = window.XPO_CONTENT || {}, preview = false;
  try {
    const draft = JSON.parse(localStorage.getItem('xposetu-content'));
    if (draft && draft.updated > (content.updated || 0)) { content = draft; preview = true; }
  } catch (e) { /* storage band ho to published content hi */ }

  const page = location.pathname.split('/').pop() || 'index.html';
  try {
    if (content.cards && content.cards[page]) applyCards(content.cards[page]);
    if (content.pages && content.pages[page]) applyHero(content.pages[page]);
    applySettings(content.settings || {});
  } catch (e) { console.error('Content apply nahi hua:', e); }

  if (preview) {
    const tag = document.createElement('div');
    tag.textContent = 'Preview: changes abhi publish nahi hue';
    tag.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2000;background:#0f2342;color:#ffc928;border-radius:30px;padding:7px 14px;font:600 12px Inter,sans-serif';
    document.body.append(tag);
  }
})();
