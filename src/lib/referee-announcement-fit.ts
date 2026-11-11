/** Fit dense announcements without clipping sections or changing the foul-row heights. */
export function fitAnnouncement(node: HTMLElement) {
 const panel = node.closest<HTMLElement>('.outcome-panel');
 if (!panel) return;
 let stopped = false;
 let frame = 0;
 function fit() {
  if (stopped || !panel) return;
  node.style.fontSize = '';
  const base = parseFloat(getComputedStyle(node).fontSize);
  const bottomPadding = parseFloat(getComputedStyle(node.parentElement!).paddingBottom) || 0;
  const border = parseFloat(getComputedStyle(panel).borderBottomWidth) || 0;
  const available = Math.floor(panel.getBoundingClientRect().bottom - border - bottomPadding - node.getBoundingClientRect().top);
  if (available <= 0) return;
  let size = base;
  for (let attempt = 0; attempt < 8 && node.scrollHeight > available; attempt++) {
   const next = Math.max(6, size * Math.min(.96, available / node.scrollHeight * .98));
   if (next === size) break;
   size = next;
   node.style.fontSize = `${size}px`;
  }
 }
 function schedule() {
  if (stopped) return;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(fit);
 }
 const resize = new ResizeObserver(schedule); resize.observe(panel);
 const changes = new MutationObserver(schedule); changes.observe(node, { childList: true, subtree: true, characterData: true });
 window.addEventListener('resize', schedule);
 void document.fonts.ready.then(schedule);
 fit(); schedule();
 return { destroy() { stopped = true; cancelAnimationFrame(frame); resize.disconnect(); changes.disconnect(); window.removeEventListener('resize', schedule); } };
}
