const frames = [...document.querySelectorAll('.shot')];
const frameLabels = ['Vista del autolavado', 'Enjuague a presión · Imagen ilustrativa', 'Limpieza interior · Imagen ilustrativa'];
const hero = document.querySelector('.intro');
const label = document.querySelector('#frame-label');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
let current = 0;
let timer;
let pointerInside = false;
let inView = true;

function schedule() {
  clearTimeout(timer);
  if (hero.matches(':focus-within') || pointerInside || preference.matches || !inView || document.hidden) return;
  timer = setTimeout(() => {
    frames[current].classList.remove('active');
    frames[current].setAttribute('aria-hidden', 'true');
    current = (current + 1) % frames.length;
    frames[current].classList.add('active');
    frames[current].removeAttribute('aria-hidden');
    label.textContent = frameLabels[current];
    schedule();
  }, 5000);
}

hero.addEventListener('pointerenter', event => {
  if (event.pointerType === 'mouse') {
    pointerInside = true;
    schedule();
  }
});
hero.addEventListener('pointerleave', () => {
  pointerInside = false;
  schedule();
});
hero.addEventListener('focusin', schedule);
hero.addEventListener('focusout', () => queueMicrotask(schedule));
preference.addEventListener('change', schedule);
document.addEventListener('visibilitychange', schedule);

if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  }).observe(hero);

  const reveal = new IntersectionObserver((entries, observer) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (!preference.matches) {
        target.animate(
          [{ opacity: .5, transform: 'translateY(15px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 650, easing: 'cubic-bezier(.2,.72,.3,1)' }
        );
      }
    }
  }, { threshold: .2 });
  document.querySelectorAll('h1, main h2, .process-grid > div, .combo-card, .booking-card form, .footer-main > *')
    .forEach(element => reveal.observe(element));
}
schedule();

const mobileMenu = document.querySelector('.mobile-menu');
if (mobileMenu) {
  mobileMenu.addEventListener('click', event => {
    if (event.target.closest('a')) mobileMenu.open = false;
  });
  mobileMenu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobileMenu.open) {
      mobileMenu.open = false;
      mobileMenu.querySelector('summary').focus();
    }
  });
}


