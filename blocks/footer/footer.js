import { createTag } from '../../scripts/shared.js';
import { icon, iconLabel, iconName } from '../header/header.js';

/* Synopsys footer. All copy comes from the footer document (/footer):
   1 link columns (h3 + list per column) · 2 language label + list (bold = current) ·
   3 social links (icons) + logo link · 4 copyright paragraph + legal links */

const EXTERNAL_TOKEN = /\s*:external:\s*/;

/** Footer document: /content/footer.plain.html (local preview), else /footer.plain.html (DA/EDS). */
async function fetchFooter() {
  // the /content copy only exists on the local preview: elsewhere skip it (no 404 in the console)
  const local = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
  let resp = local ? await fetch('/content/footer.plain.html') : null;
  if (!resp?.ok) resp = await fetch('/footer.plain.html');
  if (!resp.ok) return [];
  const tpl = document.createElement('template');
  tpl.innerHTML = await resp.text();
  tpl.content.querySelectorAll('img[src]').forEach((img) => {
    img.setAttribute('src', new URL(img.getAttribute('src'), resp.url).href);
  });
  tpl.content.querySelectorAll('source[srcset]').forEach((s) => {
    s.setAttribute('srcset', new URL(s.getAttribute('srcset'), resp.url).href);
  });
  const root = tpl.content.querySelector('main') || tpl.content;
  return [...root.children].filter((el) => el.tagName === 'DIV');
}

/** Site-relative href for this site's own pages, full URL otherwise. */
function hrefOf(a) {
  const raw = a.getAttribute('href') || '';
  if (raw.startsWith('#')) return raw;
  try {
    const url = new URL(raw, window.location.href);
    const own = url.origin === window.location.origin || /\.aem\.(page|live)$/.test(url.hostname);
    return own ? `${url.pathname}${url.search}${url.hash}` : url.href;
  } catch (e) {
    return raw;
  }
}

/** Copy of an authored link; a trailing `:external:` token opens it in a new tab. */
function cloneLink(a) {
  const link = createTag('a', { href: hrefOf(a) });
  const isExt = !!a.querySelector('.icon-external') || EXTERNAL_TOKEN.test(a.textContent);
  [...a.childNodes].forEach((n) => {
    if (n.nodeType === Node.ELEMENT_NODE && n.classList.contains('icon-external')) return;
    const copy = n.cloneNode(true);
    if (copy.nodeType === Node.TEXT_NODE) copy.textContent = copy.textContent.replace(EXTERNAL_TOKEN, '');
    link.append(copy);
  });
  link.querySelectorAll('picture').forEach((pic) => pic.replaceWith(pic.querySelector('img')));
  link.querySelectorAll('img').forEach((img) => { img.loading = 'lazy'; });
  if (isExt) {
    link.target = '_blank';
    link.rel = 'noopener';
  }
  return link;
}

const DESKTOP = window.matchMedia('(width >= 1200px)');

/** Mobile: one column open at a time (as on the source); desktop: all columns shown. */
function syncAccordion(cols) {
  cols.querySelectorAll('.footer-column-toggle').forEach((btn) => {
    if (DESKTOP.matches) {
      btn.removeAttribute('aria-expanded');
      btn.closest('.footer-column').classList.remove('is-open');
    } else if (!btn.hasAttribute('aria-expanded')) btn.setAttribute('aria-expanded', 'false');
  });
}

function buildColumns(section) {
  const cols = createTag('div', { class: 'footer-columns' });
  let col = null;
  [...(section?.children || [])].forEach((el, i) => {
    if (/^H[1-6]$/.test(el.tagName)) {
      col = createTag('div', { class: 'footer-column' });
      const btn = createTag('button', { type: 'button', class: 'footer-column-toggle', 'aria-controls': `footer-links-${i}` }, el.textContent.trim());
      const current = col;
      btn.addEventListener('click', () => {
        if (DESKTOP.matches) return;
        const open = !current.classList.contains('is-open');
        cols.querySelectorAll('.footer-column').forEach((c) => {
          c.classList.toggle('is-open', c === current && open);
          c.querySelector('.footer-column-toggle').setAttribute('aria-expanded', String(c === current && open));
        });
      });
      const heading = createTag('h2', { class: 'footer-heading' });
      heading.append(btn);
      col.append(heading);
      cols.append(col);
    } else if (el.tagName === 'UL' && col) {
      const ul = createTag('ul', { class: 'footer-links', id: col.querySelector('button').getAttribute('aria-controls') });
      el.querySelectorAll(':scope > li').forEach((li) => {
        const a = li.querySelector('a');
        if (a) ul.append(createTag('li', {}, cloneLink(a)));
      });
      col.append(ul);
    }
  });
  syncAccordion(cols);
  DESKTOP.addEventListener('change', () => syncAccordion(cols));
  return cols;
}

/** Language list → native select (as on the source); choosing a language opens its site. */
function buildLanguage(section) {
  const list = section?.querySelector('ul');
  if (!list) return null;
  const label = section.querySelector(':scope > p')?.textContent.trim() || '';
  const wrap = createTag('div', { class: 'footer-lang' });
  wrap.innerHTML = icon('globe', 'footer-lang-icon');
  const select = createTag('select', { class: 'footer-lang-select', 'aria-label': label });
  const current = list.querySelector('strong a, b a');
  list.querySelectorAll('a').forEach((a) => {
    const option = createTag('option', { value: hrefOf(a) }, a.textContent.trim());
    if (a === current) option.selected = true;
    select.append(option);
  });
  select.addEventListener('change', () => { window.location.href = select.value; });
  wrap.append(select);
  return wrap;
}

function buildSocialRow(section) {
  const row = createTag('div', { class: 'footer-social-row' });
  const ul = createTag('ul', { class: 'footer-social' });
  section?.querySelectorAll('ul a').forEach((a) => {
    const name = iconName(a);
    const link = name ? createTag('a', { href: hrefOf(a) }) : cloneLink(a);
    if (name) {
      // `:name:` icon from the code's /icons folder; the link text is its accessible name
      link.append(createTag('img', {
        src: `${window.hlx?.codeBasePath || ''}/icons/${name}.svg`, alt: '', width: 16, height: 16, loading: 'lazy',
      }));
      link.setAttribute('aria-label', iconLabel(a));
    }
    const img = link.querySelector('img');
    if (img && img.alt) {
      link.setAttribute('aria-label', img.alt);
      img.alt = '';
    }
    link.target = '_blank';
    link.rel = 'noopener';
    ul.append(createTag('li', {}, link));
  });
  row.append(ul);
  const logoA = section?.querySelector(':scope > p a');
  if (logoA) {
    const logo = cloneLink(logoA);
    logo.classList.add('footer-logo');
    row.append(logo);
  }
  return row;
}

function buildLegal(section) {
  const legal = createTag('div', { class: 'footer-legal' });
  const copy = section?.querySelector(':scope > p');
  if (copy) legal.append(createTag('span', { class: 'footer-copyright' }, copy.textContent.trim()));
  const ul = createTag('ul', { class: 'footer-legal-links' });
  section?.querySelectorAll('ul a').forEach((a) => ul.append(createTag('li', {}, cloneLink(a))));
  legal.append(ul);
  return legal;
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const [colsSec, langSec, socialSec, legalSec] = await fetchFooter();
  const inner = createTag('div', { class: 'footer-inner' });
  const top = createTag('div', { class: 'footer-top' });
  top.append(buildColumns(colsSec));
  const lang = buildLanguage(langSec);
  if (lang) top.append(lang);
  const social = buildSocialRow(socialSec);
  // as on the source: the logo sits on top on mobile and in the social row on desktop
  const bottomLogo = social.querySelector('.footer-logo');
  if (bottomLogo) {
    const topLogo = bottomLogo.cloneNode(true);
    topLogo.classList.replace('footer-logo', 'footer-logo-top');
    inner.append(topLogo);
  }
  inner.append(top, social, buildLegal(legalSec));
  block.replaceChildren(inner);
}
