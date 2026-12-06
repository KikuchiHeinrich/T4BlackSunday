/* Native video playback: original panicked artwork, visible hand action, no WebGL requirement. */
(function () {
  const root = document.documentElement;
  const video = document.getElementById('typing-video');
  const motionButton = document.getElementById('motion-toggle');
  const playButton = document.getElementById('studio-play');
  const status = document.getElementById('animation-status');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let userPaused = false, explicitPlay = false, inView = true, failed = false, blocked = false, toastTimeout;
  try { userPaused = localStorage.getItem('t4-motion') === 'paused'; } catch { /* Optional preference. */ }
  video.muted = true;video.playsInline = true;
  const wantsMotion = () => !userPaused && (!reduceMotion.matches || explicitPlay);
  const shouldPlay = () => wantsMotion() && inView && !document.hidden;
  function updateUI() {
    const playing = !video.paused && !failed;
    video.style.visibility = failed ? 'hidden' : 'visible';
    root.dataset.motion = wantsMotion() ? 'playing' : 'paused';
    motionButton.setAttribute('aria-pressed', String(!playing));
    motionButton.textContent = playing ? '暂停动画' : '播放动画';
    motionButton.disabled = false;
    motionButton.title = playing ? '暂停赶工动画' : '播放赶工动画';
    playButton.hidden = playing || !inView || document.hidden;
    playButton.querySelector('span').textContent = failed ? '重试赶工动画' : '播放赶工动画';
    status.innerHTML = '<i></i> ' + (failed ? '动画暂未加载 · 点击重试' : playing ? '双手赶工中 · 动画播放中' : blocked ? '点击播放赶工动画' : '赶工动画 · 已暂停');
    if (!wantsMotion()) {
      document.querySelectorAll('.coffee-particle').forEach(particle => {
        particle.getAnimations().forEach(animation => animation.cancel());particle.remove();
      });
    }
  }
  function syncPlayback() {
    if (shouldPlay() && !failed) {
      const attempt = video.play();
      if (attempt) attempt.catch(error => {
        if (shouldPlay() && error.name !== 'AbortError') {blocked=true;updateUI();}
      });
    } else video.pause();
    updateUI();
  }
  function requestPlay() {
    userPaused=false;explicitPlay=true;blocked=false;
    try {localStorage.setItem('t4-motion','playing');} catch { /* Optional preference. */ }
    if (failed) {failed=false;video.load();}
    syncPlayback();
  }
  motionButton.addEventListener('click', () => {
    if (video.paused || failed) requestPlay();
    else {
      userPaused=true;explicitPlay=false;
      try {localStorage.setItem('t4-motion','paused');} catch { /* Optional preference. */ }
      syncPlayback();
    }
  });
  playButton.addEventListener('click', requestPlay);
  function mediaReady() {failed=false;root.classList.add('frames-ready');syncPlayback();}
  video.addEventListener('loadeddata', mediaReady);
  video.addEventListener('playing', () => {blocked=false;updateUI();});
  video.addEventListener('pause', updateUI);
  video.addEventListener('error', () => {failed=true;root.classList.remove('frames-ready');updateUI();});
  reduceMotion.addEventListener('change', () => {explicitPlay=false;syncPlayback();});
  document.addEventListener('visibilitychange', () => {
    root.classList.toggle('page-hidden',document.hidden);syncPlayback();
  });
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
    inView=entry.isIntersecting;syncPlayback();
  }).observe(video);
  document.querySelectorAll('.sticker-card').forEach(card => {
    card.addEventListener('click', () => {
      card.classList.remove('sticker-pop');void card.offsetWidth;card.classList.add('sticker-pop');
      const toast=document.getElementById('toast');toast.textContent=card.dataset.reaction;toast.classList.add('show');
      clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>toast.classList.remove('show'),3500);
    });
  });
  // Cached media can finish before this script registers loadeddata.
  // Never rely on a past event to reveal a video that is already playing.
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) mediaReady();
  else syncPlayback();
})();
