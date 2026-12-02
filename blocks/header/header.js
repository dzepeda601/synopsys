import { createTag } from '../../scripts/shared.js';

const ICON_PATHS = {
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.3-4 4.3-6 8-6s6.7 2 8 6"/>',
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.2 6.8h.01"/>',
  linkedin: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 10.5V16M8 7.8h.01M11.5 16v-5.5M11.5 13c0-1.5 1-2.6 2.4-2.6s2.1 1 2.1 2.6V16"/>',
  youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="m10 9.2 5 2.8-5 2.8Z"/>',
  link: '<path d="M7 17 17 7M8 7h9v9"/>',
  bag: '<path d="M5.5 8h13l-1 12.5h-11L5.5 8Z"/><path d="M9 8V7a3 3 0 0 1 6 0v1"/>',
  sparkle: '<path d="M12 3.5 13.9 9l5.6 2-5.6 2L12 18.5 10.1 13l-5.6-2 5.6-2Z"/><path d="M18.5 3v3M17 4.5h3"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  caret: '<path d="M7 10l5 5 5-5Z" fill="currentColor" stroke="none"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
};

/**
 * Inline stroke icon (inherits currentColor).
 * @param {string} name
 * @param {string} [cls]
 * @returns {string}
 */
export function icon(name, cls = '') {
  return `<svg class="chrome-icon chrome-icon-${name} ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[name] || ICON_PATHS.link}</svg>`;
}

/**
 * Authored link as a site-relative path (or the full URL for external links).
 * @param {HTMLAnchorElement} a
 * @returns {string}
 */
export function authoredHref(a) {
  const raw = a.getAttribute('href') || '';
  try {
    const url = new URL(raw, window.location.href);
    const sameSite = url.origin === window.location.origin
      || /\.aem\.(page|live)$/.test(url.hostname);
    if (!sameSite) return url.href;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch (e) {
    return raw;
  }
}

/* ==========================================================================
   Synopsys header: utility bar + main bar with hover mega menus, search drawer,
   mobile drawer. All copy comes from the nav document (/nav):
   1 utility (brand links, language label + list, ask link) · 2 logo · 3 menus ·
   4 tools (search link, **CTA**) · 5 labels (`key: value` list)
   ========================================================================== */

const DESKTOP = window.matchMedia('(width >= 1200px)');
const EXTERNAL_TOKEN = /\s*:external:\s*/;

/** Nav document: /content/nav.plain.html (local preview), else /nav.plain.html (DA/EDS). */
async function fetchNav() {
  // the /content copy only exists on the local preview: elsewhere skip it (no 404 in the console)
  const local = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
  let resp = local ? await fetch('/content/nav.plain.html') : null;
  if (!resp?.ok) resp = await fetch('/nav.plain.html');
  if (!resp.ok) return [];
  const html = await resp.text();
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  // images are authored relative to the nav document
  tpl.content.querySelectorAll('img[src]').forEach((img) => {
    img.setAttribute('src', new URL(img.getAttribute('src'), resp.url).href);
  });
  tpl.content.querySelectorAll('source[srcset]').forEach((s) => {
    s.setAttribute('srcset', new URL(s.getAttribute('srcset'), resp.url).href);
  });
  const root = tpl.content.querySelector('main') || tpl.content;
  return [...root.children].filter((el) => el.tagName === 'DIV');
}

/** `key: value` list items of the labels section. */
function parseLabels(section) {
  const labels = {};
  section?.querySelectorAll('li').forEach((li) => {
    const [key, ...rest] = li.textContent.split(':');
    if (key && rest.length) labels[key.trim().toLowerCase()] = rest.join(':').trim();
  });
  return labels;
}

/**
 * Copy of an authored link with a site-relative href; a trailing `:external:` token
 * (or icon) opens it in a new tab with an external-link icon.
 */
function cloneLink(a, labels) {
  const link = createTag('a', { href: authoredHref(a) });
  const marker = a.querySelector('.icon-external');
  const isExt = !!marker || EXTERNAL_TOKEN.test(a.textContent);
  [...a.childNodes].forEach((n) => {
    if (n.nodeType === Node.ELEMENT_NODE && n.classList.contains('icon-external')) return;
    link.append(n.cloneNode(true));
  });
  link.querySelectorAll('img').forEach((img) => {
    img.alt = img.alt || '';
    img.loading = 'lazy';
  });
  link.querySelectorAll('picture img, img').forEach((img) => img.closest('picture')?.replaceWith(img));
  [...link.childNodes].forEach((n) => {
    if (n.nodeType === Node.TEXT_NODE) n.textContent = n.textContent.replace(EXTERNAL_TOKEN, ' ').replace(/\u200b/g, '');
  });
  if (isExt) {
    link.target = '_blank';
    link.rel = 'noopener';
    link.insertAdjacentHTML('beforeend', icon('external', 'header-external'));
    if (labels.external) link.setAttribute('aria-description', labels.external);
  }
  return link;
}

/** Text after the first link of a list item (the link's subtitle). */
function subtitleOf(li) {
  const clone = li.cloneNode(true);
  clone.querySelectorAll('a, ul, ol').forEach((n) => n.remove());
  return clone.textContent.replace(/\s+/g, ' ').trim();
}

/**
 * Name of an authored icon in an element: a decorated `span.icon-<name>` (EDS) or a raw
 * `:name:` token (local fragment). The `:external:` marker is not an icon.
 * @param {Element} el
 * @returns {string}
 */
export function iconName(el) {
  const span = el.querySelector('span.icon');
  const cls = span && [...span.classList].find((c) => c.startsWith('icon-') && c !== 'icon-external');
  if (cls) return cls.slice(5);
  const m = el.textContent.match(/:([a-z0-9-]+):/);
  return m && m[1] !== 'external' ? m[1] : '';
}

/** Text of an element without icon spans or `:name:` tokens. */
export function iconLabel(el) {
  const clone = el.cloneNode(true);
  clone.querySelectorAll('span.icon').forEach((i) => i.remove());
  return clone.textContent.replace(/:[a-z0-9-]+:/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Inline the logo SVG (same-origin only) so it follows currentColor. */
async function inlineLogo(src, holder) {
  try {
    const url = new URL(src, window.location.href);
    if (url.origin !== window.location.origin || !/\.svg$/i.test(url.pathname)) return;
    const resp = await fetch(url);
    if (!resp.ok) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = await resp.text();
    const svg = tmp.querySelector('svg');
    if (!svg) return;
    svg.querySelectorAll('script').forEach((s) => s.remove());
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.classList.add('header-logo-svg');
    holder.replaceChildren(svg);
  } catch (e) { /* keep the <img> */ }
}

/** A list item whose first paragraph is only a (linked) image is a promo card. */
function isPromo(li) {
  const first = li.firstElementChild;
  return first?.tagName === 'P' && !!first.querySelector('img') && !first.textContent.trim();
}

function buildPromo(li, labels) {
  const [media, title, desc, ...rest] = li.querySelectorAll(':scope > p');
  const card = createTag('div', { class: 'header-promo' });
  const mediaLink = media.querySelector('a');
  const img = media.querySelector('img').cloneNode(true);
  img.loading = 'lazy';
  const mediaEl = mediaLink ? cloneLink(mediaLink, labels) : createTag('span');
  mediaEl.replaceChildren(img);
  mediaEl.classList.add('header-promo-media');
  mediaEl.setAttribute('tabindex', '-1');
  card.append(mediaEl);
  if (title) card.append(createTag('p', { class: 'header-promo-title' }, title.textContent.trim()));
  if (desc) card.append(createTag('p', { class: 'header-promo-desc' }, desc.textContent.trim()));
  rest.forEach((p) => {
    const a = p.querySelector('a');
    if (!a) return;
    const cta = cloneLink(a, labels);
    cta.classList.add('header-more');
    // "Learn more" alone is ambiguous: screen readers also hear the promo title
    if (title) cta.append(createTag('span', { class: 'visually-hidden' }, `: ${title.textContent.trim()}`));
    card.append(createTag('p', { class: 'header-promo-cta' }, cta));
  });
  return card;
}

function buildGroup(li, labels) {
  const group = createTag('div', { class: 'header-group' });
  const paras = [...li.querySelectorAll(':scope > p')];
  const headP = paras.shift();
  const list = li.querySelector(':scope > ul');
  if (headP && headP.textContent.trim()) {
    const headLink = headP.querySelector('a');
    const head = createTag('p', { class: 'header-group-title' });
    if (headLink) head.append(cloneLink(headLink, labels));
    else head.append(...headP.cloneNode(true).childNodes);
    if (head.querySelector('img')) group.classList.add('header-group-has-icon');
    // an italic heading marks a shaded (highlighted) column
    if (headP.querySelector('em, i')) group.classList.add('header-group-shaded');
    group.append(head);
  }
  // paragraphs before the list: description; after it: "View all" links
  paras.forEach((p) => {
    const a = p.querySelector('a');
    if (a && p.textContent.trim() === a.textContent.trim()) {
      const more = cloneLink(a, labels);
      more.classList.add('header-more');
      group.append(createTag('p', { class: 'header-group-more' }, more));
    } else {
      group.append(createTag('p', { class: 'header-group-desc' }, p.textContent.trim()));
    }
  });
  if (list) {
    const ul = createTag('ul', { class: 'header-links' });
    [...list.children].forEach((item) => {
      const a = item.querySelector('a');
      if (!a) return;
      const link = cloneLink(a, labels);
      const sub = subtitleOf(item);
      const img = link.querySelector('img');
      const text = createTag('span', { class: 'header-link-text' });
      [...link.childNodes].filter((n) => n !== img && !(n.classList?.contains('header-external')))
        .forEach((n) => text.append(n));
      const title = createTag('span', { class: 'header-link-title' });
      title.append(...text.childNodes);
      const ext = link.querySelector('.header-external');
      if (ext) title.append(ext);
      text.append(title);
      if (sub) {
        text.append(createTag('span', { class: 'header-link-sub' }, sub));
        ul.classList.add('header-links-sub');
      }
      if (img) link.classList.add('header-link-icon');
      link.replaceChildren(...[img, text].filter(Boolean));
      ul.append(createTag('li', {}, link));
    });
    group.append(ul);
    const more = group.querySelector(':scope > .header-group-more');
    if (more) group.append(more);
  }
  return group;
}

/** Mega menu panel content: icon-headed groups share a shaded card; promos sit on the right. */
function buildPanel(list, labels) {
  const panel = createTag('div', { class: 'header-panel-inner' });
  const featured = createTag('div', { class: 'header-panel-featured' });
  const columns = createTag('div', { class: 'header-panel-columns' });
  let promo = null;
  [...list.children].forEach((li) => {
    if (isPromo(li)) {
      promo = buildPromo(li, labels);
      return;
    }
    const group = buildGroup(li, labels);
    if (group.classList.contains('header-group-has-icon') && group.querySelector('.header-links-sub')) featured.append(group);
    else columns.append(group);
  });
  if (featured.children.length) panel.append(featured);
  if (columns.children.length) {
    if (featured.children.length) columns.classList.add('header-panel-grid');
    panel.append(columns);
  }
  if (promo) {
    panel.append(createTag('div', { class: 'header-panel-promo' }, promo));
    panel.classList.add('has-promo');
  }
  const count = (featured.children.length || columns.children.length) + (promo ? 1 : 0);
  panel.style.setProperty('--panel-cols', String(featured.children.length || count));
  return panel;
}

function closeAll(block, except) {
  block.querySelectorAll('.header-nav-item.is-open').forEach((item) => {
    if (item === except) return;
    item.classList.remove('is-open');
    item.querySelector('.header-nav-trigger')?.setAttribute('aria-expanded', 'false');
  });
}

/** Panel: centred on the viewport, but never starting right of its trigger (as on the source). */
function placePanel(item) {
  const panel = item.querySelector('.header-panel');
  const trigger = item.querySelector('.header-nav-trigger');
  if (!panel || !DESKTOP.matches) return;
  panel.style.left = '';
  const bar = item.closest('.header-main').getBoundingClientRect();
  const width = panel.offsetWidth;
  const centred = (window.innerWidth - width) / 2;
  const left = Math.max(0, Math.min(trigger.getBoundingClientRect().left, centred));
  panel.style.left = `${left - bar.left}px`;
}

/**
 * A menu item: trigger button + panel. Desktop: opens on hover/click below the bar.
 * Mobile: replaces the drawer list (back button in the bar returns).
 */
function makeItem({
  label, content, id, block, iconName = '',
}) {
  const item = createTag('li', { class: 'header-nav-item' });
  const trigger = createTag('button', {
    type: 'button', class: 'header-nav-trigger', 'aria-expanded': 'false', 'aria-controls': id,
  });
  trigger.innerHTML = `${iconName ? icon(iconName, 'header-row-icon') : ''}<span>${label}</span>${icon('caret', 'header-caret')}`;
  const panel = createTag('div', { class: 'header-panel', id });
  panel.append(content);
  item.append(trigger, panel);

  const open = () => {
    closeAll(block, item);
    item.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
    placePanel(item);
  };
  const close = () => {
    item.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
  };
  let timer;
  item.addEventListener('mouseenter', () => {
    if (!DESKTOP.matches) return;
    clearTimeout(timer);
    open();
  });
  item.addEventListener('mouseleave', () => {
    if (!DESKTOP.matches) return;
    timer = setTimeout(close, 120);
  });
  trigger.addEventListener('click', () => {
    if (item.classList.contains('is-open')) close();
    else open();
    if (!DESKTOP.matches) {
      block.classList.toggle('has-subpanel', item.classList.contains('is-open'));
      if (item.classList.contains('is-open')) block.querySelector('.header-bar-back')?.focus();
    }
  });
  item.addEventListener('focusout', (e) => {
    if (DESKTOP.matches && !item.contains(e.relatedTarget)) close();
  });
  return item;
}

function buildNav(section, labels, block) {
  const nav = createTag('nav', { class: 'header-nav', 'aria-label': labels.navigation || 'Main' });
  const ul = createTag('ul', { class: 'header-nav-list' });
  const top = section?.querySelector('ul');
  [...(top?.children || [])].forEach((li, i) => {
    const sub = li.querySelector(':scope > ul');
    const own = li.querySelector(':scope > a, :scope > p > a, :scope > strong > a');
    const label = (own?.textContent || [...li.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE || (n.nodeType === Node.ELEMENT_NODE && !['UL', 'OL'].includes(n.tagName))).map((n) => n.textContent).join(' ')).replace(/\s+/g, ' ').trim();
    if (!sub) {
      const item = createTag('li', { class: 'header-nav-item' });
      item.append(own ? cloneLink(own, labels) : createTag('span', {}, label));
      ul.append(item);
      return;
    }
    ul.append(makeItem({
      label, content: buildPanel(sub, labels), id: `header-panel-${i}`, block,
    }));
    return;
  });
  nav.append(ul);
  return nav;
}

function buildLanguage(heading, list, labels) {
  if (!list) return null;
  const links = [...list.querySelectorAll('a')];
  const current = list.querySelector('strong a') || links[0];
  const wrap = createTag('div', { class: 'header-lang' });
  const btn = createTag('button', {
    type: 'button', class: 'header-lang-trigger', 'aria-expanded': 'false', 'aria-controls': 'header-lang-menu',
  });
  btn.innerHTML = `${icon('globe')}<span>${current?.textContent.trim() || ''}</span>`;
  const menu = createTag('div', { class: 'header-lang-menu', id: 'header-lang-menu' });
  const title = heading?.textContent.trim() || labels.language;
  if (title) {
    menu.append(createTag('p', { class: 'header-lang-title' }, title));
    btn.setAttribute('aria-label', `${title}: ${current?.textContent.trim() || ''}`);
  }
  const ul = createTag('ul');
  links.forEach((a) => {
    const link = cloneLink(a, labels);
    if (a === current) link.setAttribute('aria-current', 'true');
    ul.append(createTag('li', {}, link));
  });
  menu.append(ul);
  wrap.append(btn, menu);
  const set = (open) => {
    wrap.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
  };
  btn.addEventListener('click', () => set(!wrap.classList.contains('is-open')));
  document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) set(false); });
  wrap.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { set(false); btn.focus(); }
  });
  return wrap;
}

function buildSearch(a, labels, block) {
  const label = a.textContent.trim();
  const btn = createTag('button', { type: 'button', class: 'header-search-trigger', 'aria-expanded': 'false', 'aria-controls': 'header-search' });
  btn.setAttribute('aria-label', labels.search || label);
  btn.innerHTML = icon('search');
  const drawer = createTag('div', { class: 'header-search', id: 'header-search', role: 'dialog', 'aria-label': label });
  const head = createTag('div', { class: 'header-search-head' });
  const cancel = createTag('button', { type: 'button', class: 'header-search-cancel' }, labels['search-cancel'] || '×');
  head.append(createTag('p', { class: 'header-search-title' }, label), cancel);
  const form = createTag('form', { class: 'header-search-form', action: authoredHref(a), role: 'search' });
  const fieldId = 'header-search-q';
  const input = createTag('input', {
    type: 'search', name: 'q', id: fieldId, placeholder: labels['search-placeholder'] || '', autocomplete: 'off',
  });
  form.innerHTML = icon('search', 'header-search-icon');
  form.append(createTag('label', { for: fieldId, class: 'visually-hidden' }, label), input);
  drawer.append(head, form);
  const overlay = createTag('div', { class: 'header-overlay' });
  const set = (open) => {
    block.classList.toggle('is-search-open', open);
    btn.setAttribute('aria-expanded', String(open));
    if (open) input.focus();
  };
  btn.addEventListener('click', () => set(!block.classList.contains('is-search-open')));
  cancel.addEventListener('click', () => { set(false); btn.focus(); });
  overlay.addEventListener('click', () => set(false));
  drawer.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { set(false); btn.focus(); }
  });
  return { btn, drawer, overlay };
}

/**
 * loads and decorates the header
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const sections = await fetchNav();
  const [utilSec, brandSec, navSec, toolsSec, labelSec] = sections;
  const labels = parseLabels(labelSec);
  block.replaceChildren();

  /* utility bar */
  const utility = createTag('div', { class: 'header-utility' });
  const brands = createTag('div', { class: 'header-brands' });
  const right = createTag('div', { class: 'header-utility-tools' });
  const utilParas = [...(utilSec?.querySelectorAll(':scope > p') || [])];
  const langList = utilSec?.querySelector(':scope > ul');
  const langHeading = langList?.previousElementSibling?.tagName === 'P' && !langList.previousElementSibling.querySelector('a')
    ? langList.previousElementSibling : null;
  const lastLink = [...utilParas].reverse().find((p) => p.querySelector('a') && langList && (p.compareDocumentPosition(langList) & Node.DOCUMENT_POSITION_PRECEDING));
  utilParas.forEach((p) => {
    if (p === langHeading || p === lastLink) return;
    const a = p.querySelector('a');
    if (a) brands.append(cloneLink(a, labels));
  });
  const lang = buildLanguage(langHeading, langList, labels);
  if (lang) right.append(lang);
  if (lastLink) {
    const ask = cloneLink(lastLink.querySelector('a'), labels);
    ask.classList.add('header-ask');
    ask.insertAdjacentHTML('afterbegin', icon('sparkle'));
    right.append(ask);
  }
  utility.append(brands, right);

  /* main bar */
  const mainBar = createTag('div', { class: 'header-main' });
  const inner = createTag('div', { class: 'header-main-inner' });
  const brandA = brandSec?.querySelector('a');
  const logo = createTag('a', { class: 'header-logo', href: brandA ? authoredHref(brandA) : '/' });
  const logoImg = brandSec?.querySelector('img');
  const logoIcon = brandA ? iconName(brandA) : '';
  if (logoImg) {
    const img = logoImg.cloneNode(true);
    logo.setAttribute('aria-label', img.alt || brandA?.textContent.trim() || '');
    img.alt = '';
    logo.append(img);
    inlineLogo(img.src, logo);
  } else if (logoIcon) {
    // `:name:` icon from the code's /icons folder, inlined so it follows currentColor
    logo.setAttribute('aria-label', iconLabel(brandA));
    inlineLogo(`${window.hlx?.codeBasePath || ''}/icons/${logoIcon}.svg`, logo);
  } else if (brandA) logo.textContent = brandA.textContent.trim();

  const nav = buildNav(navSec, labels, block);
  const tools = createTag('div', { class: 'header-tools' });
  const drawerFoot = createTag('div', { class: 'header-drawer-foot' });
  let search = null;
  let promo = null;
  toolsSec?.querySelectorAll(':scope > p').forEach((p) => {
    const a = p.querySelector('a');
    // a lone (linked) image starts the mobile promo card; following paragraphs belong to it
    if (p.querySelector('img') && !p.textContent.trim()) {
      promo = createTag('div', { class: 'header-mobile-promo' });
      const head = createTag('div', { class: 'header-mobile-promo-head' });
      const img = p.querySelector('img').cloneNode(true);
      img.loading = 'lazy';
      const logoLink = a ? cloneLink(a, labels) : createTag('span');
      logoLink.replaceChildren(img);
      logoLink.classList.add('header-mobile-promo-logo');
      head.append(logoLink);
      promo.append(head);
      drawerFoot.append(promo);
      return;
    }
    if (promo) {
      if (a && p.textContent.trim() === a.textContent.trim()) {
        const link = cloneLink(a, labels);
        link.classList.add('header-mobile-promo-link');
        link.insertAdjacentHTML('beforeend', icon('arrow'));
        promo.querySelector('.header-mobile-promo-head').append(link);
      } else {
        const text = createTag('p', { class: 'header-mobile-promo-text' });
        text.append(...p.cloneNode(true).childNodes);
        promo.append(text);
      }
      return;
    }
    if (!a) return;
    if (p.querySelector('strong a, b a')) {
      const cta = cloneLink(a, labels);
      cta.classList.add('header-cta');
      tools.append(cta);
      const mobileCta = cloneLink(a, labels);
      mobileCta.classList.add('header-cta', 'header-cta-mobile');
      drawerFoot.prepend(mobileCta);
    } else if (!search && /search/i.test(`${a.getAttribute('href')} ${a.textContent}`)) {
      search = buildSearch(a, labels, block);
      tools.append(search.btn);
    } else tools.append(cloneLink(a, labels));
  });

  /* mobile drawer: menus, then language + ask rows, then CTA and promo */
  const drawerUtil = createTag('ul', { class: 'header-nav-list header-drawer-util' });
  if (langList) {
    const langPanel = createTag('div', { class: 'header-panel-inner' });
    const group = createTag('div', { class: 'header-group' });
    if (langHeading || labels.language) group.append(createTag('p', { class: 'header-group-title' }, (langHeading?.textContent || labels.language).trim()));
    const ul = createTag('ul', { class: 'header-links header-lang-links' });
    const current = langList.querySelector('strong a') || langList.querySelector('a');
    langList.querySelectorAll('a').forEach((a) => {
      const link = cloneLink(a, labels);
      if (a === current) link.setAttribute('aria-current', 'true');
      ul.append(createTag('li', {}, link));
    });
    group.append(ul);
    langPanel.append(group);
    drawerUtil.append(makeItem({
      label: labels['language-menu'] || langHeading?.textContent.trim() || '', content: langPanel, id: 'header-panel-lang', block, iconName: 'globe',
    }));
  }
  const askSource = right.querySelector('.header-ask');
  if (askSource) {
    const ask = createTag('li', { class: 'header-nav-item header-drawer-ask' });
    const link = askSource.cloneNode(true);
    link.className = 'header-nav-link';
    ask.append(link);
    drawerUtil.append(ask);
  }

  const hamburger = createTag('button', {
    type: 'button', class: 'header-hamburger', 'aria-expanded': 'false', 'aria-controls': 'header-drawer', 'aria-label': labels['menu-open'] || 'Menu',
  });
  hamburger.innerHTML = '<span></span><span></span><span></span>';
  const barBack = createTag('button', { type: 'button', class: 'header-bar-back' });
  barBack.innerHTML = `${icon('chevronRight', 'header-back-icon')}<span>${labels.back || 'Back'}</span>`;
  barBack.addEventListener('click', () => {
    const openItem = block.querySelector('.header-drawer .header-nav-item.is-open');
    closeAll(block);
    block.classList.remove('has-subpanel');
    openItem?.querySelector('.header-nav-trigger')?.focus();
  });
  const drawer = createTag('div', { class: 'header-drawer', id: 'header-drawer' });
  drawer.append(nav, drawerUtil, drawerFoot);
  inner.append(logo, barBack, drawer, tools, hamburger);
  mainBar.append(inner);
  block.append(utility, mainBar);
  if (search) block.append(search.drawer, search.overlay);

  const setMenu = (open) => {
    block.classList.toggle('is-menu-open', open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', (open ? labels['menu-close'] : labels['menu-open']) || 'Menu');
    document.body.classList.toggle('is-locked', open && !DESKTOP.matches);
    if (!open) {
      closeAll(block);
      block.classList.remove('has-subpanel');
    }
  };
  hamburger.addEventListener('click', () => setMenu(!block.classList.contains('is-menu-open')));

  block.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const openItem = block.querySelector('.header-nav-item.is-open');
    if (openItem) {
      closeAll(block);
      openItem.querySelector('.header-nav-trigger')?.focus();
    } else if (block.classList.contains('is-menu-open')) {
      setMenu(false);
      hamburger.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (DESKTOP.matches && !block.contains(e.target)) closeAll(block);
  });
  // crossing the breakpoint resets every open state
  DESKTOP.addEventListener('change', () => {
    setMenu(false);
    block.classList.remove('is-search-open');
  });
  window.addEventListener('resize', () => {
    const openItem = block.querySelector('.header-nav-item.is-open');
    if (openItem) placePanel(openItem);
  });

  // transparent over a full-bleed hero/carousel first section, as on the source
  const first = document.querySelector('main > .section:first-child, main > div:first-child');
  if (first?.querySelector('.carousel, .hero')) block.classList.add('is-overlay');
}
