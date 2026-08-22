/**
 * Presentation controller.
 *
 * Scenes are choreographed as "beats": each scene declares beat timings, and the
 * controller reveals elements tagged with data-at / data-until as beats advance.
 * All beat timers belong to the active scene only and are cleared on every scene
 * change, so backward navigation, number jumps and restart always replay cleanly.
 *
 * There is no visibilitychange handling on purpose: Scene 3 must survive the
 * presenter switching to the live Dashboard tab and back.
 */

const TOTAL_SCENES = 5;
const TRANSITION_MS = 780;
const TRANSITION_MS_REDUCED = 200;

/** Beat start times (ms) per scene, relative to scene enter. Beat 0 is immediate. */
const SCENE_BEATS = [
  [0, 600, 1300, 2100, 2900, 3600, 5400, 6400, 7300, 8400, 9800],
  [0, 700, 2000, 3200, 4300, 5700, 6400, 7100, 7800, 8600, 9900, 11200],
  [0, 500, 950, 1400, 1850, 2500],
  [0, 700, 1600, 2400, 3200, 4000, 5300, 6200, 7100, 8200, 9400],
  [0, 1300, 2700, 4100, 6300, 8700, 10800, 12800, 14300, 15800, 17300, 18800],
];

const CAMERA_BY_SCENE = ['lab', 'reveal', 'proof', 'edge', 'macro'];

/** Camera stage per scene, driven by the current beat. */
function stageFor(sceneIndex, beat) {
  switch (sceneIndex) {
    case 0:
      if (beat <= 4) return 'a';
      if (beat <= 6) return 'travel';
      if (beat === 7) return 'b';
      return 'return';
    case 1:
      if (beat <= 1) return 'freeze';
      if (beat <= 4) return 'locker';
      if (beat <= 9) return 'flow';
      return 'edge';
    case 2:
      return 'proof';
    case 3:
      return beat <= 5 ? 'object' : 'pipeline';
    case 4:
      if (beat <= 3) return `z${beat}`;
      if (beat <= 6) return 'nodes';
      return 'close';
    default:
      return 'a';
  }
}

export function createPresentation(root) {
  const scenes = Array.from(root.querySelectorAll('.scene'));
  const progressEl = root.querySelector('#progress');
  const timerEl = root.querySelector('#timer');
  const timerStartBtn = root.querySelector('#timer-start');

  const params = new URLSearchParams(window.location.search);
  const timerEnabled = params.get('timer') === '1';
  const frozenBeat = params.has('beat') ? Math.max(0, Number(params.get('beat')) || 0) : null;
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReducedMotion = motionQuery.matches;

  let currentScene = 0;
  let isTransitioning = false;
  let transitionTimer = null;
  let beatTimers = [];

  let timerStarted = false;
  let timerOrigin = 0;
  let timerRaf = null;

  if (timerEnabled && timerEl && timerStartBtn) {
    timerEl.hidden = false;
    timerStartBtn.hidden = false;
  }

  /* ---------- helpers ---------- */

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatElapsed(ms) {
    const totalSec = Math.floor(ms / 1000);
    return `${pad2(Math.floor(totalSec / 60))}:${pad2(totalSec % 60)}`;
  }

  function tickTimer() {
    if (!timerStarted || !timerEl) return;
    timerEl.textContent = formatElapsed(performance.now() - timerOrigin);
    timerRaf = requestAnimationFrame(tickTimer);
  }

  function startTimer() {
    if (!timerEnabled || timerStarted || !timerEl || !timerStartBtn) return;
    timerStarted = true;
    timerOrigin = performance.now();
    timerStartBtn.hidden = true;
    timerEl.classList.add('is-running');
    tickTimer();
  }

  function updateProgress() {
    if (!progressEl) return;
    progressEl.textContent = `${pad2(currentScene + 1)} / ${pad2(TOTAL_SCENES)}`;
  }

  function clearBeatTimers() {
    beatTimers.forEach((id) => clearTimeout(id));
    beatTimers = [];
  }

  function lastBeat(sceneIndex) {
    return (SCENE_BEATS[sceneIndex] || [0]).length - 1;
  }

  /* ---------- beat engine ---------- */

  function applyBeat(sceneIndex, beat) {
    const scene = scenes[sceneIndex];
    if (!scene) return;

    scene.dataset.beat = String(beat);
    scene.dataset.stage = stageFor(sceneIndex, beat);

    scene.querySelectorAll('[data-at], [data-until]').forEach((el) => {
      const at = el.dataset.at === undefined ? 0 : Number(el.dataset.at);
      const until = el.dataset.until === undefined ? Infinity : Number(el.dataset.until);
      el.classList.toggle('is-on', beat >= at && beat <= until);
    });
  }

  function playBeats(sceneIndex) {
    clearBeatTimers();

    const beats = SCENE_BEATS[sceneIndex] || [0];

    // ?beat=N freezes a scene on one beat (rehearsal / layout checking).
    if (frozenBeat !== null) {
      applyBeat(sceneIndex, Math.min(frozenBeat, beats.length - 1));
      return;
    }

    if (prefersReducedMotion) {
      applyBeat(sceneIndex, beats.length - 1);
      return;
    }

    applyBeat(sceneIndex, 0);

    beats.forEach((delay, beat) => {
      if (beat === 0) return;
      const id = window.setTimeout(() => {
        if (currentScene !== sceneIndex) return;
        applyBeat(sceneIndex, beat);
      }, delay);
      beatTimers.push(id);
    });
  }

  /** Presenter shortcut: land on the final beat of the current scene. */
  function skipToEnd() {
    clearBeatTimers();
    applyBeat(currentScene, lastBeat(currentScene));
  }

  function replayBeats() {
    playBeats(currentScene);
  }

  function resetScene(sceneIndex) {
    const scene = scenes[sceneIndex];
    if (!scene) return;
    scene.classList.remove('is-entered', 'is-settled');
    applyBeat(sceneIndex, 0);
  }

  /* ---------- scene transitions ---------- */

  function applySceneClasses(from, to) {
    scenes.forEach((scene, i) => {
      const isTarget = i === to;
      const isLeaving = i === from && from !== to;
      scene.classList.toggle('is-active', isTarget);
      scene.classList.toggle('is-leaving', isLeaving);
      scene.hidden = !isTarget && !isLeaving;
      if (isTarget) scene.removeAttribute('hidden');
    });
  }

  function finishTransition(to) {
    scenes.forEach((scene, i) => {
      scene.classList.remove('is-leaving');
      scene.hidden = i !== to;
      scene.classList.toggle('is-active', i === to);
    });
    const scene = scenes[to];
    if (scene) scene.classList.add('is-settled');
    isTransitioning = false;
    transitionTimer = null;
  }

  function enterScene(index) {
    const scene = scenes[index];
    if (!scene) return;

    scene.classList.remove('is-entered', 'is-settled');
    void scene.offsetWidth;
    scene.classList.add('is-entered');

    playBeats(index);
  }

  function goTo(index, options = {}) {
    const { force = false } = options;
    const nextIndex = Math.max(0, Math.min(TOTAL_SCENES - 1, index));

    if (!force && (isTransitioning || nextIndex === currentScene)) return;

    if (timerEnabled && currentScene === 0 && nextIndex === 1) startTimer();

    const from = currentScene;
    currentScene = nextIndex;

    clearBeatTimers();
    scenes.forEach((_, i) => {
      if (i !== nextIndex) resetScene(i);
    });

    updateProgress();
    root.dataset.camera = CAMERA_BY_SCENE[nextIndex] || 'lab';
    root.dataset.direction = nextIndex >= from ? 'forward' : 'back';
    root.classList.toggle('reduced-motion', prefersReducedMotion);

    isTransitioning = true;
    applySceneClasses(from, nextIndex);
    enterScene(nextIndex);

    if (transitionTimer) clearTimeout(transitionTimer);
    const duration = prefersReducedMotion ? TRANSITION_MS_REDUCED : TRANSITION_MS;
    transitionTimer = window.setTimeout(() => finishTransition(nextIndex), duration);
  }

  function next() {
    goTo(currentScene + 1);
  }

  function prev() {
    goTo(currentScene - 1);
  }

  function restart() {
    goTo(0, { force: true });
  }

  async function requestFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Fullscreen may be blocked by the browser; the deck still works.
    }
  }

  /* ---------- input ---------- */

  function onKeyDown(e) {
    if (e.key === 'Escape') return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    switch (e.key) {
      case 'ArrowRight':
      case ' ':
      case 'PageDown':
        e.preventDefault();
        next();
        break;
      case 'ArrowLeft':
      case 'PageUp':
        e.preventDefault();
        prev();
        break;
      case 'ArrowDown':
        e.preventDefault();
        skipToEnd();
        break;
      case 'ArrowUp':
        e.preventDefault();
        replayBeats();
        break;
      case 'Home':
        e.preventDefault();
        goTo(0);
        break;
      case 'End':
        e.preventDefault();
        goTo(TOTAL_SCENES - 1);
        break;
      case 'r':
      case 'R':
        e.preventDefault();
        restart();
        break;
      case 'f':
      case 'F':
        e.preventDefault();
        requestFullscreen();
        break;
      case '1':
      case '2':
      case '3':
      case '4':
      case '5':
        e.preventDefault();
        goTo(Number(e.key) - 1);
        break;
      default:
        break;
    }
  }

  function onMotionPreferenceChange(e) {
    prefersReducedMotion = e.matches;
    root.classList.toggle('reduced-motion', prefersReducedMotion);
    playBeats(currentScene);
  }

  function bind() {
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
    document.addEventListener('selectstart', (e) => e.preventDefault());

    if (typeof motionQuery.addEventListener === 'function') {
      motionQuery.addEventListener('change', onMotionPreferenceChange);
    }

    if (timerStartBtn) {
      timerStartBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        startTimer();
      });
    }

    const img = root.querySelector('.product-image');
    const frame = root.querySelector('.product-frame');
    if (img && frame) {
      const markMissing = () => frame.classList.add('image-missing');
      img.addEventListener('error', markMissing);
      if (img.complete && img.naturalWidth === 0) markMissing();
    }
  }

  function destroy() {
    clearBeatTimers();
    if (transitionTimer) clearTimeout(transitionTimer);
    if (timerRaf) cancelAnimationFrame(timerRaf);
    document.removeEventListener('keydown', onKeyDown);
    if (typeof motionQuery.removeEventListener === 'function') {
      motionQuery.removeEventListener('change', onMotionPreferenceChange);
    }
  }

  function init() {
    root.classList.add('is-ready');
    root.classList.toggle('reduced-motion', prefersReducedMotion);

    const startScene = Math.max(
      0,
      Math.min(TOTAL_SCENES - 1, (Number(params.get('scene')) || 1) - 1)
    );

    scenes.forEach((scene, i) => {
      scene.hidden = i !== startScene;
      scene.classList.toggle('is-active', i === startScene);
      applyBeat(i, 0);
    });

    currentScene = startScene;
    root.dataset.camera = CAMERA_BY_SCENE[startScene];
    updateProgress();
    bind();
    enterScene(startScene);
  }

  return { init, goTo, next, prev, restart, destroy };
}
