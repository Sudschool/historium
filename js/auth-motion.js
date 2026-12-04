export function createAuthMotion(card, hidePasswords) {
  const panels = Array.from(card.querySelectorAll('[data-auth-panel]'));
  const switches = card.querySelectorAll('[data-auth-switch]');
  const banner = card.querySelector('.auth-switcher');
  const narrowLayout = window.matchMedia('(max-width: 43rem)');
  let timer = null;

  const positions = { login: 0, register: 1 };
  const property = (name, value) => card.style.setProperty(name, value);

  function finish(mode, moveFocus) {
    window.clearInterval(timer);
    timer = null;
    card.dataset.mode = mode;
    property('--auth-progress', positions[mode]);
    for (const name of ['--auth-mobile-height', '--auth-banner-y', '--auth-fields-y']) {
      card.style.removeProperty(name);
    }
    for (const item of switches) item.inert = item.dataset.authSwitch !== mode;
    for (const panel of panels) panel.inert = panel.dataset.authPanel !== mode;
    card.removeAttribute('aria-busy');

    if (moveFocus && card.contains(document.activeElement)) {
      panels[positions[mode]].querySelector('.auth-title').focus({ preventScroll: true });
    }
  }

  function animate(mode) {
    if (timer !== null || card.dataset.mode === mode) return;
    const from = positions[card.dataset.mode];
    const to = positions[mode];
    const mobile = narrowLayout.matches;
    const duration = mobile ? 725 : 900;
    const heights = mobile ? panels.map(panel => panel.querySelector('.auth-panel-content').offsetHeight) : null;
    const bannerHeight = mobile ? banner.getBoundingClientRect().height : 0;

    function paint(progress) {
      property('--auth-progress', progress);
      if (heights) {
        const height = heights[0] + (heights[1] - heights[0]) * progress;
        property('--auth-mobile-height', `${height}px`);
        property('--auth-banner-y', `${height * progress}px`);
        property('--auth-fields-y', `${-bannerHeight * progress}px`);
      }
    }

    paint(from);
    card.setAttribute('aria-busy', 'true');
    card.focus({ preventScroll: true });
    for (const item of switches) item.inert = true;
    for (const panel of panels) panel.inert = true;
    hidePasswords();

    let elapsed = 0;
    let lastFrame = performance.now();
    // Advance across multiple frames even if the browser delays one timer tick.
    timer = window.setInterval(() => {
      const now = performance.now();
      elapsed += Math.min(now - lastFrame, 100);
      lastFrame = now;
      const fraction = Math.min(elapsed / duration, 1);
      const eased = fraction * fraction * (3 - 2 * fraction);
      paint(from + (to - from) * eased);
      if (fraction === 1) finish(mode, true);
    }, 16);
  }

  return {
    animate,
    reset: (mode) => finish(mode, false),
    get moving() { return timer !== null; },
  };
}
