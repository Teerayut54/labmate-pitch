/**
 * LabMate V3 presentation controller.
 * Each scene runs its own finite cinematic timeline, then holds.
 * Presenter input can interrupt and inspect any beat without stale timers.
 */
const TOTAL_SCENES = 5;
const TRANSITION_MS = 620;

// Delay before advancing to each next beat. Total: ~11s / 16s / 22s / 10s / 24s.
const SCENE_TIMELINES = [
  [850, 850, 900, 850, 900, 950, 950, 1050, 950, 1100],
  [1000, 1000, 1200, 1100, 1200, 1150, 1150, 1150, 1250, 1300, 1350, 1800],
  [900, 900, 650, 1000, 1200, 1000, 900, 950, 1200, 1000, 900, 900, 1200, 1000, 900, 950, 1000, 1150, 1100, 1400],
  [1200, 1300, 1400, 1400, 1500, 1700],
  [1000, 1000, 1100, 1200, 1100, 1200, 1100, 1100, 1100, 1100, 1100, 1200, 1300, 1300, 1200, 1100, 1100, 1300, 1200, 1200, 1200, 1700],
];

const CAMERA_BY_SCENE = ['human', 'handoff', 'edge', 'pattern', 'network'];

function stageFor(sceneIndex, beat) {
  if (sceneIndex === 0) {
    if (beat <= 1) return 'establish';
    if (beat <= 3) return 'request';
    if (beat <= 5) return 'route';
    if (beat <= 7) return 'walk';
    if (beat === 8) return 'arrive';
    if (beat === 9) return 'retry';
    return 'summary';
  }
  if (sceneIndex === 1) {
    if (beat <= 2) return 'timeline';
    if (beat <= 4) return 'async';
    if (beat <= 9) return 'flow';
    return 'proof';
  }
  if (sceneIndex === 2) {
    if (beat <= 5) return 'sense';
    if (beat <= 9) return 'secure';
    if (beat <= 13) return 'assist';
    if (beat <= 18) return 'connect';
    return 'final';
  }
  if (sceneIndex === 3) {
    if (beat <= 3) return 'university';
    if (beat <= 5) return 'facility';
    return 'pattern';
  }
  if (beat <= 6) return 'network';
  if (beat <= 9) return 'systems';
  if (beat <= 12) return 'nodes';
  if (beat <= 18) return 'business';
  return 'close';
}

export function createPresentation(root) {
  const scenes = Array.from(root.querySelectorAll('.scene'));
  const progressEl = root.querySelector('#progress');
  const playbackEl = root.querySelector('#playback');
  const timerEl = root.querySelector('#timer');
  const timerStartBtn = root.querySelector('#timer-start');
  const params = new URLSearchParams(window.location.search);
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let currentScene = 0;
  let currentBeat = 0;
  let prefersReducedMotion = motionQuery.matches;
  let isTransitioning = false;
  let sceneTimer = null;
  let transitionTimer = null;
  let autoplaying = false;
  let timerStarted = false;
  let timerOrigin = 0;
  let timerRaf = null;

  const timerEnabled = params.get('timer') === '1';
  if (timerEnabled && timerEl && timerStartBtn) {
    timerEl.hidden = false;
    timerStartBtn.hidden = false;
  }

  const pad2 = (n) => String(n).padStart(2, '0');
  const lastBeat = (sceneIndex) => SCENE_TIMELINES[sceneIndex].length;
  const clampBeat = (sceneIndex, beat) => {
    if (beat === 'last') return lastBeat(sceneIndex);
    const value = Number(beat);
    return Number.isFinite(value) ? Math.max(0, Math.min(lastBeat(sceneIndex), value)) : 0;
  };

  function updateHud() {
    if (progressEl) {
      progressEl.textContent = `${pad2(currentScene + 1)} / ${pad2(TOTAL_SCENES)} · ${pad2(currentBeat + 1)}/${pad2(lastBeat(currentScene) + 1)}`;
    }
    if (playbackEl) {
      playbackEl.textContent = autoplaying ? 'PLAYING' : currentBeat === lastBeat(currentScene) ? 'HOLD' : 'MANUAL';
      playbackEl.classList.toggle('is-held', !autoplaying);
    }
  }

  function applyBeat(sceneIndex, beat) {
    const scene = scenes[sceneIndex];
    if (!scene) return;
    scene.dataset.beat = String(beat);
    scene.dataset.stage = stageFor(sceneIndex, beat);
    scene.querySelectorAll('[data-at], [data-until]').forEach((element) => {
      const at = element.dataset.at === undefined ? 0 : Number(element.dataset.at);
      const until = element.dataset.until === undefined ? Infinity : Number(element.dataset.until);
      element.classList.toggle('is-on', beat >= at && beat <= until);
    });
  }

  function clearSceneTimer() {
    if (sceneTimer !== null) window.clearTimeout(sceneTimer);
    sceneTimer = null;
    autoplaying = false;
  }

  function scheduleNextBeat() {
    clearSceneTimer();
    if (prefersReducedMotion || currentBeat >= lastBeat(currentScene)) {
      if (prefersReducedMotion) {
        currentBeat = lastBeat(currentScene);
        applyBeat(currentScene, currentBeat);
      }
      updateHud();
      return;
    }
    autoplaying = true;
    updateHud();
    const sceneAtSchedule = currentScene;
    const beatAtSchedule = currentBeat;
    const delay = SCENE_TIMELINES[currentScene][currentBeat];
    sceneTimer = window.setTimeout(() => {
      if (currentScene !== sceneAtSchedule || currentBeat !== beatAtSchedule) return;
      currentBeat += 1;
      applyBeat(currentScene, currentBeat);
      scheduleNextBeat();
    }, delay);
  }

  function playSceneFromStart() {
    clearSceneTimer();
    currentBeat = 0;
    const scene = scenes[currentScene];
    scene.classList.remove('is-entered');
    void scene.offsetWidth;
    scene.classList.add('is-entered');
    applyBeat(currentScene, currentBeat);
    updateHud();
    scheduleNextBeat();
  }

  function skipToEnd() {
    clearSceneTimer();
    currentBeat = lastBeat(currentScene);
    applyBeat(currentScene, currentBeat);
    updateHud();
  }

  function manualAdvance() {
    clearSceneTimer();
    if (currentBeat < lastBeat(currentScene)) {
      currentBeat += 1;
      applyBeat(currentScene, currentBeat);
      updateHud();
      return;
    }
    goTo(currentScene + 1, { autoplay: true });
  }

  function manualRetreat() {
    clearSceneTimer();
    if (currentBeat > 0) {
      currentBeat -= 1;
      applyBeat(currentScene, currentBeat);
      updateHud();
      return;
    }
    goTo(currentScene - 1, { beat: 'last', autoplay: false });
  }

  function resetScene(index) {
    const scene = scenes[index];
    if (!scene) return;
    scene.classList.remove('is-entered', 'is-settled', 'is-leaving');
    applyBeat(index, 0);
  }

  function finishTransition(target) {
    scenes.forEach((scene, index) => {
      scene.hidden = index !== target;
      scene.classList.toggle('is-active', index === target);
      scene.classList.remove('is-leaving');
    });
    scenes[target]?.classList.add('is-settled');
    isTransitioning = false;
    transitionTimer = null;
  }

  function goTo(index, options = {}) {
    const { force = false, beat = 0, autoplay = beat === 0 } = options;
    const target = Math.max(0, Math.min(TOTAL_SCENES - 1, index));
    const targetBeat = clampBeat(target, beat);
    if (!force && isTransitioning) return;
    clearSceneTimer();

    if (!force && target === currentScene) {
      currentBeat = targetBeat;
      applyBeat(currentScene, currentBeat);
      updateHud();
      if (autoplay) scheduleNextBeat();
      return;
    }

    if (timerEnabled && currentScene === 0 && target === 1) startTimer();
    const from = currentScene;
    currentScene = target;
    currentBeat = targetBeat;
    scenes.forEach((_, i) => { if (i !== target) resetScene(i); });
    root.dataset.camera = CAMERA_BY_SCENE[target];
    root.dataset.direction = target >= from ? 'forward' : 'back';
    root.classList.toggle('reduced-motion', prefersReducedMotion);

    scenes.forEach((scene, i) => {
      const isTarget = i === target;
      const isLeaving = i === from && from !== target;
      scene.hidden = !isTarget && !isLeaving;
      scene.classList.toggle('is-active', isTarget);
      scene.classList.toggle('is-leaving', isLeaving);
    });
    const targetScene = scenes[target];
    targetScene.classList.remove('is-entered', 'is-settled');
    void targetScene.offsetWidth;
    targetScene.classList.add('is-entered');
    applyBeat(target, currentBeat);
    updateHud();

    isTransitioning = true;
    if (transitionTimer) window.clearTimeout(transitionTimer);
    transitionTimer = window.setTimeout(() => {
      finishTransition(target);
      if (autoplay) scheduleNextBeat();
    }, prefersReducedMotion ? 120 : TRANSITION_MS);
  }

  function tickTimer() {
    if (!timerStarted || !timerEl) return;
    const total = Math.floor((performance.now() - timerOrigin) / 1000);
    timerEl.textContent = `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
    timerRaf = requestAnimationFrame(tickTimer);
  }

  function startTimer() {
    if (!timerEnabled || timerStarted || !timerEl || !timerStartBtn) return;
    timerStarted = true;
    timerOrigin = performance.now();
    timerStartBtn.hidden = true;
    tickTimer();
  }

  async function requestFullscreen() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    } catch {
      // Fullscreen permission is optional; presentation remains functional.
    }
  }

  function onKeyDown(event) {
    if (event.key === 'Escape') return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target?.tagName)) return;
    if (['ArrowRight', ' ', 'PageDown'].includes(event.key)) {
      event.preventDefault();
      manualAdvance();
    } else if (['ArrowLeft', 'PageUp'].includes(event.key)) {
      event.preventDefault();
      manualRetreat();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      skipToEnd();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      playSceneFromStart();
    } else if (event.key === 'Home') {
      event.preventDefault();
      goTo(0, { force: true, autoplay: true });
    } else if (event.key === 'End') {
      event.preventDefault();
      goTo(TOTAL_SCENES - 1, { beat: 'last', autoplay: false });
    } else if (event.key.toLowerCase() === 'r') {
      event.preventDefault();
      goTo(0, { force: true, autoplay: true });
    } else if (event.key.toLowerCase() === 'f') {
      event.preventDefault();
      requestFullscreen();
    } else if (/^[1-5]$/.test(event.key)) {
      event.preventDefault();
      goTo(Number(event.key) - 1, { autoplay: true });
    }
  }

  function onMotionPreferenceChange(event) {
    prefersReducedMotion = event.matches;
    root.classList.toggle('reduced-motion', prefersReducedMotion);
    if (prefersReducedMotion) skipToEnd();
  }

  function init() {
    root.classList.add('is-ready');
    root.classList.toggle('reduced-motion', prefersReducedMotion);
    const startScene = Math.max(0, Math.min(TOTAL_SCENES - 1, (Number(params.get('scene')) || 1) - 1));
    const hasBeat = params.has('beat');
    currentScene = startScene;
    currentBeat = hasBeat ? clampBeat(startScene, params.get('beat')) : 0;
    root.dataset.camera = CAMERA_BY_SCENE[startScene];
    scenes.forEach((scene, index) => {
      scene.hidden = index !== startScene;
      scene.classList.toggle('is-active', index === startScene);
      applyBeat(index, index === startScene ? currentBeat : 0);
    });
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('wheel', preventInteraction, { passive: false });
    document.addEventListener('selectstart', preventInteraction);
    motionQuery.addEventListener?.('change', onMotionPreferenceChange);
    timerStartBtn?.addEventListener('click', startTimer);

    const image = root.querySelector('.product-image');
    const frame = root.querySelector('.product-frame');
    if (image && frame) {
      const markMissing = () => frame.classList.add('image-missing');
      image.addEventListener('error', markMissing);
      if (image.complete && image.naturalWidth === 0) markMissing();
    }
    scenes[startScene].classList.add('is-entered');
    updateHud();
    if (!hasBeat) scheduleNextBeat();
  }

  function preventInteraction(event) { event.preventDefault(); }

  function destroy() {
    clearSceneTimer();
    if (transitionTimer) window.clearTimeout(transitionTimer);
    if (timerRaf) cancelAnimationFrame(timerRaf);
    document.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('wheel', preventInteraction);
    document.removeEventListener('selectstart', preventInteraction);
    motionQuery.removeEventListener?.('change', onMotionPreferenceChange);
    timerStartBtn?.removeEventListener('click', startTimer);
  }

  return {
    init,
    goTo,
    next: manualAdvance,
    prev: manualRetreat,
    restart: () => goTo(0, { force: true, autoplay: true }),
    destroy,
  };
}
