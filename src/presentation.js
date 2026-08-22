/**
 * Presentation controller: scene state, navigation, transitions, timer.
 * Reliability-first: deterministic scene index, transition lock, reduced-motion support.
 */

const TOTAL_SCENES = 5;
const TRANSITION_MS = 650;
const TRANSITION_MS_REDUCED = 200;

export function createPresentation(root) {
  const stage = root.querySelector('#stage');
  const scenes = Array.from(root.querySelectorAll('.scene'));
  const progressEl = root.querySelector('#progress');
  const timerEl = root.querySelector('#timer');
  const timerStartBtn = root.querySelector('#timer-start');
  const workflow = root.querySelector('#workflow');
  const demoCue = root.querySelector('#demo-cue');

  const params = new URLSearchParams(window.location.search);
  const timerEnabled = params.get('timer') === '1';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let currentScene = 0;
  let isTransitioning = false;
  let transitionTimer = null;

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

  function resetWorkflow() {
    if (!workflow) return;
    workflow.classList.remove('is-animating', 'is-complete');
    workflow.querySelectorAll('.workflow-step').forEach((step) => {
      step.classList.remove('is-active', 'is-done');
    });
    if (demoCue) demoCue.classList.remove('is-visible');
  }

  function playWorkflow() {
    if (!workflow) return;
    resetWorkflow();

    if (prefersReducedMotion) {
      workflow.querySelectorAll('.workflow-step').forEach((step) => {
        step.classList.add('is-done');
      });
      workflow.classList.add('is-complete');
      if (demoCue) demoCue.classList.add('is-visible');
      return;
    }

    workflow.classList.add('is-animating');
    const steps = workflow.querySelectorAll('.workflow-step');
    const stepDelay = 280;

    steps.forEach((step, i) => {
      window.setTimeout(() => {
        if (currentScene !== 2) return;
        steps.forEach((s, j) => {
          s.classList.toggle('is-done', j < i);
          s.classList.toggle('is-active', j === i);
        });
        if (i === steps.length - 1) {
          window.setTimeout(() => {
            if (currentScene !== 2) return;
            step.classList.remove('is-active');
            step.classList.add('is-done');
            workflow.classList.add('is-complete');
            if (demoCue) demoCue.classList.add('is-visible');
          }, 320);
        }
      }, i * stepDelay);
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
      playWorkflow();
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
      resetWorkflow();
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
    // Do not hijack Escape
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

  // Prevent accidental text selection / scroll during pitch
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

    // Product image fallback if missing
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
