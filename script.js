// Shows the phone screen that belongs to the text in the middle of the window.
const steps = document.querySelectorAll('.steps article');
const observer = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    for (const step of steps) step.classList.toggle('active', step === target);
  }
}, { rootMargin: '-50% 0px -50% 0px' });
steps.forEach(step => observer.observe(step));
steps[0].classList.add('active');
document.documentElement.classList.add('js');

// Slides the widget's pages through the iPhone and marks the one that's on it.
const slides = document.querySelector('.slides');
const pages = [...slides.children];
const tabs = [...document.querySelectorAll('.pages a')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const show = page => slides.scrollTo({ left: page.offsetLeft - (slides.clientWidth - page.clientWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
const onPhone = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    pages.forEach((page, i) => {
      page.classList.toggle('active', page === target);
      if (page === target) tabs[i].setAttribute('aria-current', 'true');
      else tabs[i].removeAttribute('aria-current');
    });
  }
}, { root: slides, rootMargin: '0px -50% 0px -50%' });
pages.forEach((page, i) => {
  onPhone.observe(page);
  tabs[i].addEventListener('click', event => { event.preventDefault(); show(page); });
  // As on a real widget, its edge switches the page. A page beside the iPhone comes to it.
  page.querySelector('img').addEventListener('click', event => {
    if (!page.classList.contains('active')) return show(page);
    const { left, top, width, height } = event.target.getBoundingClientRect();
    if (event.clientX > left + width * .85) show(pages[Math.min(3, Math.floor((event.clientY - top) / height * 4))]);
  });
});

// Shows one topic of the comparison at a time, with a tab for each.
const topics = [...document.querySelectorAll('.topic')];
const bar = document.createElement('div');
bar.className = 'tabs';
bar.setAttribute('role', 'tablist');
bar.setAttribute('aria-label', 'Topics');
const choose = chosen => topics.forEach((topic, i) => {
  topic.hidden = i !== chosen;
  bar.children[i].setAttribute('aria-selected', i === chosen);
  bar.children[i].tabIndex = i === chosen ? 0 : -1;
});
topics.forEach((topic, i) => {
  const tab = document.createElement('button');
  tab.type = 'button';
  tab.id = `topic-tab-${i}`;
  tab.append(...topic.querySelector('h3').cloneNode(true).childNodes); // Its icon and name.
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', topic.id = `topic-${i}`);
  topic.setAttribute('role', 'tabpanel');
  topic.setAttribute('aria-labelledby', tab.id);
  tab.addEventListener('click', () => {
    choose(i);
    bar.scrollTo({ left: tab.offsetLeft - (bar.clientWidth - tab.clientWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
  });
  bar.append(tab);
});
bar.addEventListener('keydown', event => {
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
  if (!step) return;
  event.preventDefault();
  const next = bar.children[(topics.findIndex(topic => !topic.hidden) + step + topics.length) % topics.length];
  next.click();
  next.focus({ preventScroll: true });
});
choose(0);
document.querySelector('.topics').prepend(bar);

// Sends the launch form without leaving the page. Without this script, the browser sends it the usual way.
const form = document.querySelector('.notify');
form.addEventListener('submit', async event => {
  event.preventDefault();
  const button = form.querySelector('button');
  const status = form.querySelector('.status');
  button.disabled = true;
  status.textContent = 'Sending…';
  try {
    const response = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Web3Forms answered ${response.status}`);
    form.reset();
    status.textContent = "Thanks. You'll get an email when Mochi launches.";
  } catch (error) {
    console.error(error);
    status.textContent = "That didn't send. Check your connection and try again.";
  }
  button.disabled = false;
});

// When an iPhone turns, Safari stops between two of the widget's pages. So a new width starts over with the first one.
new ResizeObserver(() => slides.scrollTo({ left: 0, behavior: 'instant' })).observe(slides, { box: 'border-box' });
