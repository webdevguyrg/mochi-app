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
    status.textContent = "Thanks. You'll hear from us when Mochi launches.";
  } catch (error) {
    console.error(error);
    status.textContent = "That didn't send. Check your connection and try again.";
  }
  button.disabled = false;
});
