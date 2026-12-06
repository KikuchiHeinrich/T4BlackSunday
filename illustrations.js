/* Stable-expression illustration, gentle hand animation, and reaction stickers. */
(function () {
  const root = document.documentElement;
  const film = document.querySelector('.frame-film');
  const motionButton = document.getElementById('motion-toggle');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let userPaused = false, toastTimeout, typing = null, inView = true;
  try { userPaused = localStorage.getItem('t4-motion') === 'paused'; } catch { /* Optional preference. */ }
  function syncPlayback() {
    if (!typing) return;
    if (userPaused || reduceMotion.matches || document.hidden || !inView) typing.pause();
    else typing.play();
  }
  function setMotion() {
    const paused = userPaused || reduceMotion.matches;
    root.dataset.motion = paused ? 'paused' : 'playing';
    motionButton.setAttribute('aria-pressed', String(paused));
    motionButton.textContent = reduceMotion.matches ? '静态画面' : paused ? '播放动画' : '暂停动画';
    motionButton.disabled = reduceMotion.matches;
    motionButton.title = reduceMotion.matches ? '跟随系统的减少动态效果设置' : '暂停或播放页面动画';
    if (paused) {
      document.querySelectorAll('.coffee-particle').forEach(particle => {
        particle.getAnimations().forEach(animation => animation.cancel());
        particle.remove();
      });
    }
    syncPlayback();
  }
  setMotion();
  motionButton.addEventListener('click', () => {
    userPaused = !userPaused;
    try { localStorage.setItem('t4-motion', userPaused ? 'paused' : 'playing'); } catch { /* Optional preference. */ }
    setMotion();
  });
  reduceMotion.addEventListener('change', setMotion);
  document.addEventListener('visibilitychange', () => {
    root.classList.toggle('page-hidden', document.hidden);syncPlayback();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {inView=entry.isIntersecting;syncPlayback();}).observe(film);
  }
  const base = new Image();
  base.onload = async () => {
    try {
      await base.decode();
      typing = new TypingAnimation(film, base, () => {
        root.classList.remove('frames-ready');typing = null;
      });
      root.classList.add('frames-ready');syncPlayback();
    } catch { root.classList.remove('frames-ready'); }
  };
  // The same calm, closed-mouth artwork is also the static fallback.
  base.src = film.dataset.base;
  document.querySelectorAll('.sticker-card').forEach(card => {
    card.addEventListener('click', () => {
      card.classList.remove('sticker-pop'); void card.offsetWidth; card.classList.add('sticker-pop');
      const toast = document.getElementById('toast');
      toast.textContent = card.dataset.reaction;
      toast.classList.add('show');
      clearTimeout(toastTimeout); toastTimeout = setTimeout(() => toast.classList.remove('show'), 3500);
    });
  });
  document.getElementById('coffee').addEventListener('click', () => {
    if (root.dataset.motion === 'paused') return;
    typing?.encourage();
  });
})();
