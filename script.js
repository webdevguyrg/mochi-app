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
