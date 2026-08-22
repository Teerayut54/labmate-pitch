/**
 * Presentation controller.
 *
 * Scenes are choreographed as "beats": the presenter advances elements tagged
 * with data-at / data-until one beat at a time. There is no auto-play.
 *
 * There is no visibilitychange handling on purpose: Scene 3 must survive the
 * presenter switching to the live Dashboard tab and back.
 */

const TOTAL_SCENES = 5;
const TRANSITION_MS = 780;
const TRANSITION_MS_REDUCED = 200;

/** Number of beats per scene (including beat 0). */
const SCENE_BEAT_COUNT = [11, 12, 6, 11, 12];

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
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReducedMotion = motionQuery.matches;

  let currentScene = 0;
  let currentBeat = 0;
  let isTransitioning = false;
  let transitionTimer = null;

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

  function lastBeat(sceneIndex) {
    return (SCENE_BEAT_COUNT[sceneIndex] || 1) - 1;
  }

  function resolveBeat(sceneIndex, beat) {
    const last = lastBeat(sceneIndex);
    if (beat === 'last') return last;
    const n = Number(beat);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(last, n));
  }

  function updateProgress() {
    if (!progressEl) return;
    const beatTotal = lastBeat(currentScene) + 1;
    progressEl.textContent = `${pad2(currentScene + 1)} / ${pad2(TOTAL_SCENES)} · ${pad2(currentBeat + 1)}/${pad2(beatTotal)}`;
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

  function skipToEnd() {
    currentBeat = lastBeat(currentScene);
    applyBeat(currentScene, currentBeat);
    updateProgress();
  }

  function replayBeats() {
    currentBeat = 0;
    applyBeat(currentScene, 0);
    updateProgress();
  }

  function resetScene(sceneIndex) {
    const scene = scenes[sceneIndex];
    if (!scene) return;
    scene.classList.remove('is-entered', 'is-settled');
    applyBeat(sceneIndex, 0);
  }

  function advance() {
    if (currentBeat < lastBeat(currentScene)) {
      currentBeat += 1;
      applyBeat(currentScene, currentBeat);
      updateProgress();
      return;
    }
    goTo(currentScene + 1);
  }

  function retreat() {
    if (currentBeat > 0) {
      currentBeat -= 1;
      applyBeat(currentScene, currentBeat);
      updateProgress();
      return;
    }
    goTo(currentScene - 1, { beat: 'last' });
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

    applyBeat(index, currentBeat);
  }

  function goTo(index, options = {}) {
    const { force = false, beat = 0 } = options;
    const nextIndex = Math.max(0, Math.min(TOTAL_SCENES - 1, index));
    const nextBeat = resolveBeat(nextIndex, beat);

    if (!force && isTransitioning) return;

    if (!force && nextIndex === currentScene) {
      if (nextBeat === currentBeat) return;
      currentBeat = nextBeat;
      applyBeat(currentScene, currentBeat);
      updateProgress();
      return;
    }

    if (timerEnabled && currentScene === 0 && nextIndex === 1) startTimer();

    const from = currentScene;
    currentScene = nextIndex;
    currentBeat = nextBeat;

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
    advance();
  }

  function prev() {
    retreat();
  }

  function restart() {
    goTo(0, { force: true, beat: 0 });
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
        advance();
        break;
      case 'ArrowLeft':
      case 'PageUp':
        e.preventDefault();
        retreat();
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
        goTo(0, { beat: 0 });
        break;
      case 'End':
        e.preventDefault();
        goTo(TOTAL_SCENES - 1, { beat: 'last' });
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
        goTo(Number(e.key) - 1, { beat: 0 });
        break;
      default:
        break;
    }
  }

  function onMotionPreferenceChange(e) {
    prefersReducedMotion = e.matches;
    root.classList.toggle('reduced-motion', prefersReducedMotion);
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
    const startBeat = params.has('beat')
      ? resolveBeat(startScene, params.get('beat'))
      : 0;

    scenes.forEach((scene, i) => {
      scene.hidden = i !== startScene;
      scene.classList.toggle('is-active', i === startScene);
      applyBeat(i, i === startScene ? startBeat : 0);
    });

    currentScene = startScene;
    currentBeat = startBeat;
    root.dataset.camera = CAMERA_BY_SCENE[startScene];
    updateProgress();
    bind();
    enterScene(startScene);
  }

  return { init, goTo, next, prev, restart, destroy };
}
