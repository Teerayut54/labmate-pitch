import { createPresentation } from './presentation.js';

function boot() {
  const app = document.getElementById('app');
  if (!app) {
    document.body.innerHTML =
      '<div class="noscript"><h1>LabMate</h1><p>Presentation failed to initialize.</p></div>';
    return;
  }

  // Prevent browser scroll / rubber-band during pitch
  document.documentElement.classList.add('presentation-mode');
  document.body.classList.add('presentation-mode');

  const presentation = createPresentation(app);
  presentation.init();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
