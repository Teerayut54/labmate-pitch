/**
 * Presentation controller: scene state, navigation, transitions, timer.
 * Reliability-first: deterministic scene index, transition lock, reduced-motion support.
 */

const TOTAL_SCENES = 5;
const TRANSITION_MS = 650;
const TRANSITION_MS_REDUCED = 200;
const MISSION_NODE_DELAY = 280;

export function createPresentation(root) {
  const scenes = Array.from(root.querySelectorAll('.scene'));
  const progressEl = root.querySelector('#progress');
  const timerEl = root.querySelector('#timer');
  const timerStartBtn = root.querySelector('#timer-start');
  const missionCard = root.querySelector('#mission-card');
  const demoCue = root.querySelector('#demo-cue');

  const params = new URLSearchParams(window.location.search);
  const timerEnabled = params.get('timer') === '1';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let currentScene = 0;
  let isTransitioning = false;
  let transitionTimer = null;
  let missionTimers = [];

  let timerStarted = false;
  let timerOrigin = 0;
  let timerRaf = null;

  if (timerEnabled) {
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
    if (!timerStarted) return;
    timerEl.textContent = formatElapsed(performance.now() - timerOrigin);
    timerRaf = requestAnimationFrame(tickTimer);
  }

  function startTimer() {
    if (!timerEnabled || timerStarted) return;
    timerStarted = true;
    timerOrigin = performance.now();
    timerStartBtn.hidden = true;
    timerEl.classList.add('is-running');
    tickTimer();
  }

  function updateProgress() {
    progressEl.textContent = `${pad2(currentScene + 1)} / ${pad2(TOTAL_SCENES)}`;
  }

  function clearMissionTimers() {
    missionTimers.forEach((id) => clearTimeout(id));
    missionTimers = [];
  }

  function resetMission() {
    clearMissionTimers();
    if (!missionCard) return;
    missionCard.querySelectorAll('.mission-node[data-node]').forEach((node) => {
      node.classList.remove('is-active', 'is-done');
    });
    if (demoCue) demoCue.classList.remove('is-visible');
  }

  function playMission() {
    if (!missionCard) return;
    resetMission();

    const nodes = missionCard.querySelectorAll('.mission-node[data-node]');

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
          }, 320);
          missionTimers.push(t2);
        }
      }, i * MISSION_NODE_DELAY);
      missionTimers.push(t1);
    });
  }

  function applySceneClasses(from, to) {
    scenes.forEach((scene, i) => {
      const isTarget = i === to;
      const isLeaving = i === from && from !== to;

      scene.classList.toggle('is-active', isTarget);
      scene.classList.toggle('is-leaving', isLeaving);
      scene.hidden = !isTarget && !isLeaving;

      if (isTarget) {
        scene.removeAttribute('hidden');
      }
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

    if (to === 2) {
      playMission();
    }
  }

  /**
   * Navigate to scene index. Locks during transition to avoid corrupted state.
   * Rapid presses while locked are ignored (deterministic).
   */
  function goTo(index, options = {}) {
    const { force = false } = options;
    const next = Math.max(0, Math.min(TOTAL_SCENES - 1, index));

    if (!force && (isTransitioning || next === currentScene)) return;

    if (timerEnabled && currentScene === 0 && next === 1) {
      startTimer();
    }

    if (currentScene === 2 && next !== 2) {
      resetMission();
    }

    const from = currentScene;
    currentScene = next;
    updateProgress();

    const duration = prefersReducedMotion ? TRANSITION_MS_REDUCED : TRANSITION_MS;
    root.classList.toggle('reduced-motion', prefersReducedMotion);
    root.dataset.direction = next >= from ? 'forward' : 'back';

    isTransitioning = true;
    applySceneClasses(from, next);

    if (transitionTimer) clearTimeout(transitionTimer);
    transitionTimer = window.setTimeout(() => finishTransition(next), duration);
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
      // Fullscreen may be blocked; presentation still works normally.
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

  function onWheel(e) {
    e.preventDefault();
  }

  function bind() {
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('wheel', onWheel, { passive: false });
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
      img.addEventListener('error', () => {
        frame.classList.add('image-missing');
      });
      if (img.complete && img.naturalWidth === 0) {
        frame.classList.add('image-missing');
      }
    }
  }

  function init() {
    root.classList.add('is-ready');
    if (prefersReducedMotion) root.classList.add('reduced-motion');

    scenes.forEach((scene, i) => {
      scene.hidden = i !== 0;
      scene.classList.toggle('is-active', i === 0);
    });

    updateProgress();
    bind();
  }

  return { init, goTo, next, prev, restart };
}
