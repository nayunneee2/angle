// Shared corner menu: open/close on click, close on link click, Escape, or outside click.
(() => {
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.querySelector('#menu');
  if (!toggle || !menu) return;

  function setMenu(open) {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
  }

  // On devices with a mouse, resting the pointer on Menu opens it straight away; it closes shortly after
  // the pointer leaves both the label and the menu. Clicking still works everywhere.
  let openedByHover = false, closeTimer;
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (canHover) {
    const enter = () => { clearTimeout(closeTimer); if (menu.hidden) { setMenu(true); openedByHover = true; } };
    const leave = () => { clearTimeout(closeTimer); closeTimer = setTimeout(() => { if (openedByHover) setMenu(false); openedByHover = false; }, 280); };
    [toggle, menu].forEach(el => { el.addEventListener('pointerenter', enter); el.addEventListener('pointerleave', leave); });
  }
  toggle.addEventListener('click', () => {
    if (openedByHover) { openedByHover = false; return; } // already open from hover: the click keeps it open
    setMenu(menu.hidden);
  });
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menu.hidden) { setMenu(false); toggle.focus(); }
  });
  document.addEventListener('click', e => {
    if (!menu.hidden && !menu.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
  });
})();

// Logo and Menu stand upright (from their 45° tilt) once the page is scrolled down, and on hover.
(() => {
  'use strict';
  const panes = () => [document.scrollingElement, ...document.querySelectorAll('.article-column, .comparison-rail, .reading-sidebar')];
  let queued = false;
  function update() {
    queued = false;
    const scrolled = panes().some(el => el && el.scrollTop > 40);
    document.body.classList.toggle('nav-flat', scrolled);
  }
  document.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, {capture: true, passive: true});
  update();
})();
