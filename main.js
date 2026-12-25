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

/* 复制邮箱：成功后图标变成对勾；浏览器不允许复制时，把地址显示出来 */
const copy = document.querySelector('#copy'), aloud = document.querySelector('.aloud');
const address = document.querySelector('.icons a[href^="mailto:"]').getAttribute('href').slice(7);
const tip = { en: copy.dataset.en, zh: copy.dataset.zh };
copy.addEventListener('click', async () => {
  let said = { en: 'Copied', zh: '已复制' };
  try {
    await navigator.clipboard.writeText(address);
    copy.classList.add('done');
  } catch {
    said = { en: address, zh: address };
  }
  Object.assign(copy.dataset, said);
  copy.classList.add('tell');
  aloud.textContent = root.lang === 'en' ? said.en : said.zh;
  setTimeout(() => {
    Object.assign(copy.dataset, tip);
    copy.classList.remove('done', 'tell');
    aloud.textContent = '';
  }, 2000);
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

/* 点击论文配图放大，再点一下或按 Esc 关闭 */
const zoom = document.createElement('dialog');
zoom.className = 'zoom';
zoom.innerHTML = '<img alt=""><button type="button" aria-label="Close 关闭">✕</button>';
document.body.append(zoom);
document.querySelectorAll('.mark a').forEach((link) => link.addEventListener('click', (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return;   // 仍然可以在新标签页打开
  event.preventDefault();
  Object.assign(zoom.querySelector('img'), { src: link.href, alt: link.querySelector('img').alt });
  zoom.showModal();
}));
zoom.addEventListener('click', () => zoom.close());

/* 侧边栏比屏幕高时，让它先跟着滚，滚到底再停住，这样下面的内容也看得到 */
const side = document.querySelector('aside');
const fit = () => { side.style.top = `${Math.min(92, innerHeight - side.offsetHeight - 24)}px`; };
new ResizeObserver(fit).observe(side);
addEventListener('resize', fit);
