// No third-party requests, no analytics, no cookies. The chosen language is kept in localStorage.
const STORE_URL = ''; // Set to the App Store link once the app is live.

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};

const known = window.LANGS.map(([id]) => id);
function pickLang() {
  const wanted = [new URLSearchParams(location.search).get('lang'), localStorage.getItem('lang'), ...navigator.languages];
  for (const w of wanted.filter(Boolean)) {
    if (known.includes(w)) return w;
    const base = w.split('-')[0];
    const hit = known.find((k) => k.split('-')[0] === base);
    if (hit) return hit;
  }
  return 'en';
}
let lang = pickLang();
let removed = [];

// The try-it camera roll.
const PHOTOS = ['a1', 'b1', 's1', 'c1', 'a2', 's2', 'a3', 'b2', 'c2', 'a4', 's3', 'c3', 'b3', 'a5', 'c4', 'b4', 'a6', 'c5', 'b5'];
const wall = $('.wall');
const tiles = PHOTOS.map((n) => {
  const tile = el('figure', {}, el('img', { src: `assets/wall/${n}.jpg`, alt: '', loading: 'lazy', width: 360, height: 360 }));
  tile.dataset.who = n[0];
  wall.append(tile);
  return tile;
});
const still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((done) => setTimeout(done, still.matches ? 0 : ms));

// Moves the remaining tiles from where they were to where they are now.
function reflow(change) {
  const before = new Map(tiles.map((t) => [t, t.getBoundingClientRect()]));
  change();
  if (still.matches) return;
  for (const t of tiles) {
    if (t.hidden) continue;
    const a = before.get(t);
    const b = t.getBoundingClientRect();
    if (a.width) {
      t.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px)` }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.2,.7,.2,1)' });
    } else {
      t.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 400 });
    }
  }
}

const count = () => tiles.filter((t) => t.hidden).length;
function status() {
  const n = count();
  $('#count').textContent = n ? window.T[lang].gone.replace('{n}', n) : '';
  $('#undo').hidden = !n;
  $('.status').hidden = !n;
}

async function remove(who, button) {
  if (removed.includes(who)) return;
  removed.push(who);
  button.setAttribute('aria-pressed', 'true');
  button.disabled = true;
  const theirs = tiles.filter((t) => t.dataset.who === who);
  theirs.forEach((t, i) => setTimeout(() => t.classList.add('mark'), i * 60));
  await wait(800);
  theirs.forEach((t) => t.classList.add('go'));
  await wait(450);
  if (!removed.includes(who)) return;
  reflow(() => theirs.forEach((t) => (t.hidden = true)));
  status();
}

for (const who of ['a', 'b', 'c']) {
  const button = el('button', { type: 'button', ariaPressed: 'false' }, el('img', { src: `assets/wall/${who}1.jpg`, alt: '' }));
  button.setAttribute('aria-label', `${who.toUpperCase()}`);
  button.onclick = () => remove(who, button);
  $('.faces').append(button);
}
$('#undo').onclick = () => {
  removed = [];
  reflow(() => tiles.forEach((t) => { t.hidden = false; t.classList.remove('mark', 'go'); }));
  document.querySelectorAll('.faces button').forEach((b) => { b.disabled = false; b.setAttribute('aria-pressed', 'false'); });
  status();
};

// Text, screenshots, badges and the short video in the chosen language.
function render() {
  const t = window.T[lang];
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach((node) => (node.textContent = t[node.dataset.t]));

  $('.strip').replaceChildren(...t.captions.map(([title, sub], i) =>
    el('figure', {}, el('img', { src: `assets/shots/${lang}/${i + 1}.jpg`, alt: title, loading: 'lazy', width: 598, height: 1300 }), el('b', { textContent: title }), el('span', { textContent: sub }))));

  $('.does').replaceChildren(...t.groups.map((g) =>
    el('div', { className: 'group' }, el('h2', { textContent: g.title }), el('ul', {}, ...g.items.map((x) => el('li', { textContent: x }))))));

  document.querySelectorAll('.store').forEach((box) => {
    box.replaceChildren(STORE_URL
      ? el('a', { href: STORE_URL }, el('img', { src: `assets/badges/${lang}.svg`, alt: 'App Store' }))
      : el('span', { className: 'soon', textContent: t.soon }));
  });

  const video = $('#v-ad');
  video.poster = `assets/poster/ad-${lang}.jpg`;
  video.src = `assets/video/ad-${lang}.mp4`;
  status();
}

const select = $('#lang');
select.append(...window.LANGS.map(([id, name]) => el('option', { value: id, textContent: name })));
select.value = lang;
select.onchange = () => {
  lang = select.value;
  localStorage.setItem('lang', lang);
  render();
};
render();
