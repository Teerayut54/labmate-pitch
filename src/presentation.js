/**
 * LabMate V4 presentation controller.
 *
 * Scenes 1-3 play their cinematic automatically and then hold. Scenes 4-5
 * are presenter-stepped because each contains several messages that need
 * speaking time. Every transition cancels the previous timer first.
 */
const TOTAL_SCENES = 5;
const SCENE_FADE_MS = 520;

/** Delay before each next beat, per scene. Length = number of transitions. */
const SCENE_TIMELINES = [
  [900, 800, 900, 900, 900, 900, 950, 1000],
  [1000, 1100, 1100, 1000, 1100, 1200],
  [900, 1100, 1200, 1300],
  [1100, 1400, 1400, 1400, 1400, 1300, 1300],
  [1000, 1100, 1100, 1000, 1100, 1000, 1000, 1000, 1100, 1200],
];

const SCENE_MOOD = ['problem', 'solution', 'proof', 'edge', 'scale'];
const MANUAL_SCENES = new Set([3, 4]);

/** Camera stage per scene, derived from the current beat. */
function stageFor(scene, beat) {
  switch (scene) {
    case 0:
      if (beat === 0) return 'establish';
      if (beat <= 2) return 'travel';
      if (beat <= 6) return 'doubt';
      return 'arrived';
    case 1:
      if (beat === 0) return 'start';
      if (beat <= 2) return 'locker';
      if (beat <= 4) return 'watch';
      return 'done';
    case 2:
      return beat >= 4 ? 'demo' : 'proof';
    case 3:
      if (beat === 0) return 'board';
      if (beat <= 5) return `flow${beat}`;
      if (beat === 6) return 'future';
      return 'outcome';
    case 4:
      if (beat === 0) return 'lab';
      if (beat === 1) return 'facility';
      if (beat <= 5) return 'logistics';
      if (beat <= 9) return 'layers';
      return 'close';
    default:
      return 'establish';
  }
}

export function createPresentation(root) {
  const scenes = Array.from(root.querySelectorAll('.scene'));
  const progressEl = root.querySelector('#progress');
  const stateEl = root.querySelector('#playstate');
  const timerEl = root.querySelector('#timer');
  const timerBtn = root.querySelector('#timer-start');

  const params = new URLSearchParams(window.location.search);
  const timerEnabled = params.get('timer') === '1';
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let reducedMotion = motionQuery.matches;
  let currentScene = 0;
  let currentBeat = 0;
  let beatTimer = null;
  let fadeTimer = null;
  let playing = false;

  let timerRunning = false;
  let timerOrigin = 0;
  let timerRaf = null;

  const pad2 = (n) => String(n).padStart(2, '0');
  const lastBeatOf = (scene) => SCENE_TIMELINES[scene].length;
  const isManualScene = (scene) => MANUAL_SCENES.has(scene);

  /* ---------- rendering ---------- */

  function paint(scene, beat) {
    const el = scenes[scene];
    if (!el) return;
    el.dataset.beat = String(beat);
    el.dataset.stage = stageFor(scene, beat);
    el.querySelectorAll('[data-at], [data-until]').forEach((node) => {
      const from = node.dataset.at === undefined ? 0 : Number(node.dataset.at);
      const to = node.dataset.until === undefined ? Infinity : Number(node.dataset.until);
      node.classList.toggle('on', beat >= from && beat <= to);
    });
  }

  function updateHud() {
    if (progressEl) progressEl.textContent = `${pad2(currentScene + 1)} / ${pad2(TOTAL_SCENES)}`;
    if (stateEl) {
      const awaitingStep = isManualScene(currentScene) && currentBeat < lastBeatOf(currentScene);
      stateEl.textContent = playing
        ? 'PLAYING'
        : awaitingStep
          ? `STEP ${pad2(currentBeat + 1)} / ${pad2(lastBeatOf(currentScene) + 1)}`
          : 'HOLD';
      stateEl.classList.toggle('hold', !playing);
    }
  }

  /* ---------- scene playback ---------- */

  function stopBeats() {
    if (beatTimer !== null) window.clearTimeout(beatTimer);
    beatTimer = null;
    playing = false;
  }

  function queueBeat() {
    stopBeats();
    if (currentBeat >= lastBeatOf(currentScene)) {
      updateHud();
      return;
    }
    playing = true;
    updateHud();
    const scene = currentScene;
    const beat = currentBeat;
    beatTimer = window.setTimeout(() => {
      if (scene !== currentScene || beat !== currentBeat) return;
      currentBeat += 1;
      paint(currentScene, currentBeat);
      queueBeat();
    }, SCENE_TIMELINES[scene][beat]);
  }

  function holdFinalFrame() {
    stopBeats();
    currentBeat = lastBeatOf(currentScene);
    paint(currentScene, currentBeat);
    updateHud();
  }

  function playCurrentScene() {
    stopBeats();
    currentBeat = 0;
    paint(currentScene, currentBeat);

    if (isManualScene(currentScene)) {
      updateHud();
      return;
    }

    if (reducedMotion) {
      holdFinalFrame();
      return;
    }
    updateHud();
    queueBeat();
  }

  /* ---------- scene navigation ---------- */

  function goTo(index, options = {}) {
    const { hold = false } = options;
    const target = Math.max(0, Math.min(TOTAL_SCENES - 1, index));
    stopBeats();
    if (fadeTimer !== null) window.clearTimeout(fadeTimer);

    if (timerEnabled && currentScene === 0 && target === 1) startTimer();

    const previous = currentScene;
    currentScene = target;

    scenes.forEach((scene, i) => {
      if (i !== target) paint(i, 0);
      const leaving = i === previous && previous !== target;
      scene.hidden = i !== target && !leaving;
      scene.classList.toggle('active', i === target);
      scene.classList.toggle('leaving', leaving);
    });

    root.dataset.mood = SCENE_MOOD[target];
    root.dataset.direction = target >= previous ? 'forward' : 'back';

    fadeTimer = window.setTimeout(() => {
      scenes.forEach((scene, i) => {
        scene.classList.remove('leaving');
        scene.hidden = i !== target;
      });
      fadeTimer = null;
    }, reducedMotion ? 80 : SCENE_FADE_MS);

    if (hold) holdFinalFrame();
    else playCurrentScene();
  }

  const nextScene = () => {
    if (currentScene < TOTAL_SCENES - 1) goTo(currentScene + 1);
  };
  const prevScene = () => {
    if (currentScene > 0) goTo(currentScene - 1, { hold: true });
  };

  function advance() {
    stopBeats();
    if (isManualScene(currentScene) && currentBeat < lastBeatOf(currentScene)) {
      currentBeat += 1;
      paint(currentScene, currentBeat);
      updateHud();
      return;
    }
    nextScene();
  }

  function retreat() {
    stopBeats();
    if (isManualScene(currentScene) && currentBeat > 0) {
      currentBeat -= 1;
      paint(currentScene, currentBeat);
      updateHud();
      return;
    }
    prevScene();
  }

  /* ---------- presenter timer ---------- */

  function tickTimer() {
    if (!timerRunning || !timerEl) return;
    const seconds = Math.floor((performance.now() - timerOrigin) / 1000);
    timerEl.textContent = `${pad2(Math.floor(seconds / 60))}:${pad2(seconds % 60)}`;
    timerRaf = requestAnimationFrame(tickTimer);
  }

  function startTimer() {
    if (!timerEnabled || timerRunning || !timerEl) return;
    timerRunning = true;
    timerOrigin = performance.now();
    if (timerBtn) timerBtn.hidden = true;
    tickTimer();
  }

  async function goFullscreen() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    } catch {
      // Fullscreen can be blocked; the deck still runs in a normal window.
    }
  }

  /* ---------- input ---------- */

  function onKeyDown(event) {
    if (event.key === 'Escape') return;
    const tag = event.target && event.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const key = event.key;
    if (key === 'ArrowRight' || key === ' ' || key === 'PageDown') {
      event.preventDefault();
      advance();
    } else if (key === 'ArrowLeft' || key === 'PageUp') {
      event.preventDefault();
      retreat();
    } else if (key === 'ArrowDown') {
      event.preventDefault();
      holdFinalFrame();
    } else if (key === 'ArrowUp') {
      event.preventDefault();
      playCurrentScene();
    } else if (key === 'Home') {
      event.preventDefault();
      goTo(0);
    } else if (key === 'End') {
      event.preventDefault();
      goTo(TOTAL_SCENES - 1, { hold: true });
    } else if (key === 'r' || key === 'R') {
      event.preventDefault();
      goTo(0);
    } else if (key === 'f' || key === 'F') {
      event.preventDefault();
      goFullscreen();
    } else if (/^[1-5]$/.test(key)) {
      event.preventDefault();
      goTo(Number(key) - 1);
    }
  }

  function blockDefault(event) {
    event.preventDefault();
  }

  function onMotionChange(event) {
    reducedMotion = event.matches;
    root.classList.toggle('reduced-motion', reducedMotion);
    if (reducedMotion && !isManualScene(currentScene)) holdFinalFrame();
  }

  function watchImageFallbacks() {
    root.querySelectorAll('.shot').forEach((frame) => {
      const img = frame.querySelector('img');
      if (!img) return;
      const markMissing = () => frame.classList.add('no-photo');
      img.addEventListener('error', markMissing);
      if (img.complete && img.naturalWidth === 0) markMissing();
    });
  }

  function init() {
    root.classList.add('ready');
    root.classList.toggle('reduced-motion', reducedMotion);

    const start = Math.max(0, Math.min(TOTAL_SCENES - 1, (Number(params.get('scene')) || 1) - 1));
    currentScene = start;
    currentBeat = 0;
    root.dataset.mood = SCENE_MOOD[start];

    scenes.forEach((scene, i) => {
      scene.hidden = i !== start;
      scene.classList.toggle('active', i === start);
      paint(i, 0);
    });

    if (timerEnabled && timerEl && timerBtn) {
      timerEl.hidden = false;
      timerBtn.hidden = false;
    }

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('wheel', blockDefault, { passive: false });
    document.addEventListener('selectstart', blockDefault);
    motionQuery.addEventListener?.('change', onMotionChange);
    timerBtn?.addEventListener('click', startTimer);
    watchImageFallbacks();

    updateHud();
    playCurrentScene();
  }

  function destroy() {
    stopBeats();
    if (fadeTimer !== null) window.clearTimeout(fadeTimer);
    if (timerRaf) cancelAnimationFrame(timerRaf);
    document.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('wheel', blockDefault);
    document.removeEventListener('selectstart', blockDefault);
    motionQuery.removeEventListener?.('change', onMotionChange);
    timerBtn?.removeEventListener('click', startTimer);
  }

  return { init, goTo, next: nextScene, prev: prevScene, restart: () => goTo(0), destroy };
}
