/* 中英文切换：默认英文；切到中文后网址会带上 ?lang=zh，复制给别人打开的也是中文版 */
const root = document.documentElement;
const choices = [...document.querySelectorAll('[data-lang]')];
const mark = () => choices.forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === root.lang));
mark();

choices.forEach((button) => button.addEventListener('click', () => {
  // 两种语言长度不同，切换后仍停在正在看的那一块
  const here = [...document.querySelectorAll('main section')].find((s) => s.getBoundingClientRect().bottom > 90);
  const before = here.getBoundingClientRect().top;
  root.lang = button.dataset.lang;
  mark();
  if (scrollY > 0) scrollBy({ top: here.getBoundingClientRect().top - before, behavior: 'instant' });

  const url = new URL(location.href);
  if (root.lang === 'en') url.searchParams.delete('lang');
  else url.searchParams.set('lang', 'zh');
  history.replaceState(null, '', url);
}));

/* 导航标出正在看的那一块。最新动态和教育经历并排时，以刚点过的那个为准 */
const nav = document.querySelector('nav');
const stops = [...nav.querySelectorAll('a')].map((link) => ({ link, spot: document.querySelector(link.hash) }));
let current, picked;
const more = () => nav.classList.toggle('more', nav.scrollWidth - nav.clientWidth - nav.scrollLeft > 1);
const locate = () => {
  more();
  const tops = stops.map(({ spot }) => spot.getBoundingClientRect().top);
  let at = 0;
  tops.forEach((top, i) => { if (top < 120 && top > tops[at]) at = i; });
  if (scrollY > 0 && scrollY + innerHeight > root.scrollHeight - 2) at = stops.length - 1;
  if (picked !== undefined && Math.abs(tops[picked] - tops[at]) < 1) at = picked;
  if (at === current) return;
  stops[current]?.link.removeAttribute('aria-current');
  current = at;
  const { link } = stops[at];
  link.setAttribute('aria-current', 'location');
  // 手机上菜单放不下，让当前这一项滚到看得见的位置
  nav.scrollLeft = link.offsetLeft - nav.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
};
stops.forEach(({ link }, i) => link.addEventListener('click', () => { picked = i; locate(); }));
nav.addEventListener('scroll', more, { passive: true });
addEventListener('scroll', locate, { passive: true });
new ResizeObserver(locate).observe(document.querySelector('main'));

/* 复制按钮：成功后图标变成对勾；两种复制办法都不行时，执行 fallback 并显示它返回的提示 */
const write = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 有些 App 自带的浏览器不开放剪贴板，退回老办法
    const box = document.createElement('textarea');
    box.value = text;
    box.style.cssText = 'position: fixed; top: 0; opacity: 0';
    document.body.append(box);
    box.select();
    const ok = document.execCommand('copy');
    box.remove();
    return ok;
  }
};
const aloud = document.querySelector('.aloud');
const copies = (button, text, fallback) => {
  const tip = { en: button.dataset.en, zh: button.dataset.zh };
  let timer;
  button.addEventListener('click', async () => {
    const ok = await write(text);
    const said = ok ? { en: 'Copied', zh: '已复制' } : fallback();
    button.classList.toggle('done', ok);
    Object.assign(button.dataset, said);
    button.classList.add('tell');
    aloud.textContent = root.lang === 'en' ? said.en : said.zh;
    clearTimeout(timer);
    timer = setTimeout(() => {
      Object.assign(button.dataset, tip);
      button.classList.remove('done', 'tell');
      aloud.textContent = '';
    }, 2000);
  });
};
const copy = document.querySelector('#copy');
const address = document.querySelector('.icons a[href^="mailto:"]').getAttribute('href').slice(7);
copies(copy, address, () => ({ en: address, zh: address }));

/* BibTeX：点开后显示在那排链接下面，右上角可以一键复制 */
document.querySelectorAll('.links details').forEach((details) => {
  const code = details.querySelector('pre');
  const button = copy.cloneNode(true);
  button.removeAttribute('id');
  button.setAttribute('aria-label', 'Copy BibTeX 复制 BibTeX');
  Object.assign(button.dataset, { en: 'Copy', zh: '复制' });
  copies(button, code.textContent, () => {
    getSelection().selectAllChildren(code);
    return { en: 'Selected, now press Ctrl/⌘ + C', zh: '已选中，请按 Ctrl/⌘ + C' };
  });

  const panel = document.createElement('div');
  panel.className = 'bib';
  panel.hidden = !details.open;
  panel.append(code, button);
  details.parentElement.after(panel);
  details.addEventListener('toggle', () => { panel.hidden = !details.open; });
});

/* 论文切换：一作（含共同一作，默认）/ 其他。篇数自动统计，加论文时不用改 */
const works = document.querySelector('#works');
const filters = [...works.querySelectorAll('[data-show]')];
const pick = (mode) => {
  works.className = `show-${mode}`;
  // 这一组里没有论文的年份，连年份标题一起收起
  works.querySelectorAll('.year').forEach((year) => { year.hidden = !year.querySelector(mode === 'first' ? '.first' : '.papers > li:not(.first)'); });
  filters.forEach((b) => b.setAttribute('aria-pressed', b.dataset.show === mode));
};
filters.forEach((button) => {
  button.querySelector('i').textContent = works.querySelectorAll(button.dataset.show === 'first' ? '.first' : '.papers > li:not(.first)').length;
  button.addEventListener('click', () => pick(button.dataset.show));
});
pick('first');

/* 点击论文配图看原图，再点一下或按 Esc 关闭 */
const zoom = document.createElement('dialog');
zoom.className = 'zoom';
zoom.innerHTML = '<img alt=""><button type="button" aria-label="Close 关闭">✕</button>';
document.body.append(zoom);
document.querySelectorAll('.figure').forEach((link) => link.addEventListener('click', (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return;   // 仍然可以在新标签页打开
  event.preventDefault();
  Object.assign(zoom.querySelector('img'), { src: link.href, alt: link.querySelector('img').alt });
  zoom.showModal();
}));
zoom.addEventListener('click', () => zoom.close());

/* 侧边栏比屏幕高时，让它先跟着滚，滚到底再停住，这样下面的内容也看得到 */
const side = document.querySelector('aside');
const bar = document.querySelector('.bar');
const fit = () => { side.style.top = `${Math.min(bar.offsetHeight + 32, innerHeight - side.offsetHeight - 24)}px`; };
new ResizeObserver(fit).observe(side);
addEventListener('resize', fit);
