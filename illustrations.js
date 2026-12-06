/* Four hand-drawn scenes occupy a 2x2 atlas; CSS swaps whole frames. */
(function () {
  const root = document.documentElement;
  const film = document.querySelector('.frame-film');
  const motionButton = document.getElementById('motion-toggle');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let userPaused = false, boostTimeout, toastTimeout;
  try { userPaused = localStorage.getItem('t4-motion') === 'paused'; } catch { /* Optional preference. */ }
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
  }
  setMotion();
  motionButton.addEventListener('click', () => {
    userPaused = !userPaused;
    try { localStorage.setItem('t4-motion', userPaused ? 'paused' : 'playing'); } catch { /* Optional preference. */ }
    setMotion();
  });
  reduceMotion.addEventListener('change', setMotion);
  document.addEventListener('visibilitychange', () => { root.classList.toggle('page-hidden', document.hidden); });
  const sheet = new Image();
  sheet.onload = async () => {
    try { await sheet.decode(); } catch { /* onload already confirms a renderable image. */ }
    root.classList.add('frames-ready');
  };
  // Keep the original illustration visible if the sprite cannot load.
  sheet.src = film.dataset.sheet;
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
    film.classList.add('extra-inspiration');
    clearTimeout(boostTimeout); boostTimeout = setTimeout(() => film.classList.remove('extra-inspiration'), 1600);
  });
})();
