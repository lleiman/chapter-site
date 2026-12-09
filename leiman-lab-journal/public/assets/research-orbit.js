const orbit = document.querySelector('.masthead-orbit');
const control = orbit?.querySelector('.orbit-control');

if (control) {
  const pauseLabel = control.getAttribute('aria-label');
  control.addEventListener('click', () => {
    const paused = orbit.classList.toggle('is-paused');
    control.setAttribute('aria-label', paused ? control.dataset.resume : pauseLabel);
  });
  control.hidden = false;
  orbit.classList.add('is-animated');
}
