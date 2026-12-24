// Progressive enhancement only. Labels, values, diagrams and disclosures are SSR.
// Keep the caption and its separate link when the publisher's image is offline.
for (const image of document.querySelectorAll('.editorial-figure .photo-preview img')) {
  const removePreview = () => image.closest('.photo-preview')?.remove();
  image.addEventListener('error', removePreview, { once: true });
  if (image.complete && image.naturalWidth === 0) removePreview();
}

for (const figure of document.querySelectorAll('[data-figure-kind="dependency-map"]')) {
  const details = [...figure.querySelectorAll('details')];
  for (const panel of details) {
    panel.addEventListener('toggle', () => {
      const open = details.filter(item => item.open).map(item => Number(item.dataset.step));
      for (const node of figure.querySelectorAll('[data-node]')) {
        node.classList.toggle('is-active', open.includes(Number(node.dataset.node)));
      }
      for (const edge of figure.querySelectorAll('[data-branch]')) {
        const branch = Number(edge.dataset.branch);
        edge.classList.toggle('is-active', open.some(i => i === 3 || (i === 2 ? branch < 2 : branch === i)));
      }
    });
  }
  for (const node of figure.querySelectorAll('[data-node]')) {
    node.addEventListener('click', () => {
      const panel = details[Number(node.dataset.node)];
      panel.open = !panel.open;
    });
  }
  figure.classList.add('has-nodes');
}

for (const reader of document.querySelectorAll('.curve-reader')) {
  const probe = reader.parentElement.querySelector('.curve-probe');
  const dots = probe.querySelectorAll('circle');
  const values = reader.querySelectorAll('output strong');
  const input = reader.querySelector('input');
  const steps = JSON.parse(reader.dataset.steps);
  function showThreshold() {
    const { threshold, x, points } = steps[input.valueAsNumber];
    input.setAttribute('aria-valuetext', threshold);
    reader.querySelector('output b span').textContent = threshold;
    probe.setAttribute('transform', 'translate(' + x + ' 0)');
    points.forEach(({ cy, value }, j) => {
      dots[j].setAttribute('cy', cy);
      values[j].textContent = value;
    });
  }
  showThreshold();
  input.addEventListener('input', showThreshold);
  reader.querySelector('label').hidden = false;
}

// These three local, standalone HTML figures have opaque origins in sandbox.
// Accept only their own content window and a bounded intrinsic height.
const embeds = [...document.querySelectorAll('.editorial-figure[data-figure-kind="interactive"] iframe')];
if (embeds.length) {
  window.addEventListener('message', ({ source, data }) => {
    if (data?.type !== 'll:figure-height' || !Number.isSafeInteger(data.height) ||
        data.height < 100 || data.height > 1800) return;
    const frame = embeds.find(item => item.contentWindow === source);
    if (frame) frame.style.height = data.height + 'px';
  });
}

// One short transition as a figure enters view. Nothing depends on the observer.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('figure-enter');
      reveal.unobserve(target);
    }
  });
  document.querySelectorAll('.editorial-figure, .edit-comparison, .paper-prose .figure')
    .forEach(figure => reveal.observe(figure));
}
