/**
 * Presentation controller: scene state, navigation, cinematic enter/exit hooks, timer.
 * Reliability-first: deterministic scene index, transition lock, reduced-motion.
 * No visibilitychange reset — Scene 3 survives tab switches for live demo.
 */

const TOTAL_SCENES = 5;
const TRANSITION_MS = 700;
const TRANSITION_MS_REDUCED = 200;
const PROOF_NODE_DELAY = 300;
const SCALE_PHASE_MS = 750;
const SCENE5_CLOSE_MS = 1000;

const CAMERA_BY_SCENE = ['close', 'handoff', 'mission', 'network', 'vision'];

export function createPresentation(root) {
  const scenes = Array.from(root.querySelectorAll('.scene'));
  const progressEl = root.querySelector('#progress');
  const timerEl = root.querySelector('#timer');
  const timerStartBtn = root.querySelector('#timer-start');
  const missionCard = root.querySelector('#mission-card');
  const demoCue = root.querySelector('#demo-cue');
  const scaleWorld = root.querySelector('#scale-world');
  const proofChecks = () => root.querySelectorAll('.proof-check[data-node]');

  const params = new URLSearchParams(window.location.search);
  const timerEnabled = params.get('timer') === '1';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let currentScene = 0;
  let isTransitioning = false;
  let transitionTimer = null;
  let missionTimers = [];
  let sceneFxTimers = [];

  let timerStarted = false;
  let timerOrigin = 0;
  let timerRaf = null;

  if (timerEnabled && timerEl && timerStartBtn) {
    timerEl.hidden = false;
    timerStartBtn.hidden = false;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatElapsed(ms) {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${pad2(m)}:${pad2(s)}`;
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

  function setCamera(sceneIndex) {
    root.dataset.camera = CAMERA_BY_SCENE[sceneIndex] || 'close';
  }

  function clearMissionTimers() {
    missionTimers.forEach((id) => clearTimeout(id));
    missionTimers = [];
  }

  function clearSceneFxTimers() {
    sceneFxTimers.forEach((id) => clearTimeout(id));
    sceneFxTimers = [];
  }

  function resetMission() {
    clearMissionTimers();
    proofChecks().forEach((node) => {
      node.classList.remove('is-active', 'is-done');
    });
    if (missionCard) missionCard.classList.remove('is-loaded');
    if (demoCue) demoCue.classList.remove('is-visible');
  }

  function playMission() {
    resetMission();
    const nodes = proofChecks();
    if (missionCard) missionCard.classList.add('is-loaded');

    if (prefersReducedMotion) {
      nodes.forEach((node) => node.classList.add('is-done'));
      if (demoCue) demoCue.classList.add('is-visible');
      return;
    }

    nodes.forEach((node, i) => {
      const t1 = window.setTimeout(() => {
        if (currentScene !== 2) return;
        nodes.forEach((n, j) => {
          n.classList.toggle('is-done', j < i);
          n.classList.toggle('is-active', j === i);
        });
        if (i === nodes.length - 1) {
          const t2 = window.setTimeout(() => {
            if (currentScene !== 2) return;
            node.classList.remove('is-active');
            node.classList.add('is-done');
            if (demoCue) demoCue.classList.add('is-visible');
          }, 360);
          missionTimers.push(t2);
        }
      }, 420 + i * PROOF_NODE_DELAY);
      missionTimers.push(t1);
    });
  }

  function resetScalePhases() {
    if (!scaleWorld) return;
    scaleWorld.dataset.phase = '0';
  }

  function playScaleZoom() {
    if (!scaleWorld) return;
    resetScalePhases();

    if (prefersReducedMotion) {
      scaleWorld.dataset.phase = '2';
      return;
    }

    for (let phase = 0; phase <= 2; phase += 1) {
      const t = window.setTimeout(() => {
        if (currentScene !== 3) return;
        scaleWorld.dataset.phase = String(phase);
      }, phase * SCALE_PHASE_MS);
      sceneFxTimers.push(t);
    }
  }

  function resetSceneFx(keepIndex) {
    clearSceneFxTimers();
    scenes.forEach((scene, i) => {
      if (i === keepIndex) return;
      scene.classList.remove('is-entered', 'is-closing', 'is-animating', 'is-settled');
    });
    resetScalePhases();
  }

  function enterSceneFx(index) {
    const scene = scenes[index];
    if (!scene) return;

    scene.classList.remove('is-entered', 'is-closing', 'is-settled');
    scene.classList.add('is-animating');
    void scene.offsetWidth;

    if (prefersReducedMotion) {
      scene.classList.add('is-entered', 'is-settled');
      scene.classList.remove('is-animating');
      if (index === 3 && scaleWorld) scaleWorld.dataset.phase = '2';
      if (index === 4) scene.classList.add('is-closing');
      return;
    }

    sceneFxTimers.push(
      window.setTimeout(() => {
        if (currentScene !== index) return;
        scene.classList.add('is-entered');
      }, 40)
    );

    sceneFxTimers.push(
      window.setTimeout(() => {
        if (currentScene !== index) return;
        scene.classList.remove('is-animating');
        scene.classList.add('is-settled');
      }, TRANSITION_MS)
    );

    if (index === 3) playScaleZoom();

    if (index === 4) {
      sceneFxTimers.push(
        window.setTimeout(() => {
          if (currentScene !== 4) return;
          scene.classList.add('is-closing');
        }, SCENE5_CLOSE_MS)
      );
    }
  }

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
    isTransitioning = false;
    transitionTimer = null;
    if (to === 2) playMission();
  }

  function goTo(index, options = {}) {
    const { force = false } = options;
    const nextIndex = Math.max(0, Math.min(TOTAL_SCENES - 1, index));

    if (!force && (isTransitioning || nextIndex === currentScene)) return;

    if (timerEnabled && currentScene === 0 && nextIndex === 1) {
      startTimer();
    }

    if (currentScene === 2 && nextIndex !== 2) {
      resetMission();
    }

    const from = currentScene;
    currentScene = nextIndex;
    updateProgress();
    setCamera(nextIndex);
    resetSceneFx(nextIndex);

    const duration = prefersReducedMotion ? TRANSITION_MS_REDUCED : TRANSITION_MS;
    root.classList.toggle('reduced-motion', prefersReducedMotion);
    root.dataset.direction = nextIndex >= from ? 'forward' : 'back';

    isTransitioning = true;
    applySceneClasses(from, nextIndex);
    enterSceneFx(nextIndex);

    if (transitionTimer) clearTimeout(transitionTimer);
    transitionTimer = window.setTimeout(() => finishTransition(nextIndex), duration);
  }

  function next() {
    goTo(currentScene + 1);
  }

  function prev() {
    goTo(currentScene - 1);
  }

  function restart() {
    if (isTransitioning) return;
    goTo(0, { force: true });
  }

  async function requestFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Fullscreen may be blocked; presentation still works.
    }
  }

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

  function bind() {
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
    document.addEventListener('selectstart', (e) => e.preventDefault());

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

  function init() {
    root.classList.add('is-ready');
    if (prefersReducedMotion) root.classList.add('reduced-motion');

    scenes.forEach((scene, i) => {
      scene.hidden = i !== 0;
      scene.classList.toggle('is-active', i === 0);
    });

    setCamera(0);
    updateProgress();
    bind();
    enterSceneFx(0);
  }

  return { init, goTo, next, prev, restart };
}
