// Clavier (Mac) + boutons tactiles (tablette). Les pointer events gèrent plusieurs doigts à la fois.
export function createInput() {
  const s = { left: false, right: false, item: false };

  const keys = { ArrowLeft: 'left', KeyA: 'left', KeyQ: 'left', ArrowRight: 'right', KeyD: 'right' };
  addEventListener('keydown', (e) => {
    if (keys[e.code]) s[keys[e.code]] = true;
    if (e.code === 'Space' && !e.repeat) s.item = true;
    if (keys[e.code] || e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', (e) => { if (keys[e.code]) s[keys[e.code]] = false; });
  addEventListener('blur', () => { s.left = s.right = false; });

  for (const el of document.querySelectorAll('[data-control]')) {
    const name = el.dataset.control;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      if (name === 'item') s.item = true; else s[name] = true;
      el.classList.add('down');
    });
    const up = () => { if (name !== 'item') s[name] = false; el.classList.remove('down'); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
  }

  return {
    steer: () => (s.right ? 1 : 0) - (s.left ? 1 : 0),
    takeItem: () => { const q = s.item; s.item = false; return q; },
  };
}
