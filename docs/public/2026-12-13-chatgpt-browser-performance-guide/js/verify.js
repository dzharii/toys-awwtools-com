function measureCallbacks(onResult, duration = 5000) {
  if (document.hidden) {
    onResult(null, "Measurement requires a visible tab.");
    return () => {};
  }
  let first;
  let frames = 0;
  let request;
  function stop(result, message) {
    cancelAnimationFrame(request);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pagehide", onHide);
    onResult(result, message);
  }
  function onVisibility() {
    if (document.hidden) stop(null, "Cancelled because the tab was hidden.");
  }
  function onHide() { stop(null, "Cancelled on navigation."); }
  function frame(now) {
    first ??= now;
    const elapsed = now - first;
    if (elapsed >= duration) stop({ rate: (frames * 1000) / elapsed, elapsed }, "");
    else {
      frames++;
      request = requestAnimationFrame(frame);
    }
  }
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", onHide);
  request = requestAnimationFrame(frame);
  return () => stop(null, "Measurement cancelled.");
}
export const consoleSample = `// Run yourself in a visible tab. This measures callbacks, not CPU or paint.
console.log('Reduced motion:', matchMedia('(prefers-reduced-motion: reduce)').matches);
(${measureCallbacks.toString()})((result, message) => console.log(result ?? message));
`;
export function bindVerification({ motion, start, cancel, output, sample }) {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const refresh = () => { motion.textContent = `Reduced motion requested: ${media.matches ? "Yes" : "No"}`; };
  refresh();
  media.addEventListener("change", refresh);
  let stop;
  start.addEventListener("click", () => {
    output.textContent = "Measuring for five seconds…";
    start.disabled = true;
    cancel.disabled = false;
    stop = measureCallbacks((result, message) => {
      output.textContent = result ? `${result.rate.toFixed(1)} callbacks/s over ${(result.elapsed / 1000).toFixed(2)} seconds.` : message;
      start.disabled = false;
      cancel.disabled = true;
    });
  });
  cancel.addEventListener("click", () => stop?.());
  sample.textContent = consoleSample;
}
