<script>
  /** @type {{ data: { fps: number, cols: number, rows: number, frames: string[] }, class?: string }} */
  let { data, class: className = "" } = $props();

  let containerEl = $state(null);
  let frameIndex = $state(0);
  let isVisible = $state(true);
  let prefersReducedMotion = $state(false);

  $effect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    prefersReducedMotion = mq.matches;
    const handler = (e) => (prefersReducedMotion = e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  });

  $effect(() => {
    if (!containerEl) return;
    const observer = new IntersectionObserver(
      ([entry]) => (isVisible = entry.isIntersecting),
      { threshold: 0.1 },
    );
    observer.observe(containerEl);
    return () => observer.disconnect();
  });

  $effect(() => {
    if (prefersReducedMotion || !isVisible || !data?.frames?.length) return;

    const interval = 1000 / data.fps;
    let lastTime = 0;
    let raf;

    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (now - lastTime < interval) return;
      lastTime = now - ((now - lastTime) % interval);
      frameIndex = (frameIndex + 1) % data.frames.length;
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });

  const currentFrame = $derived(data?.frames?.[frameIndex] ?? "");
</script>

<pre
  bind:this={containerEl}
  class="ascii-player {className}"
  style="--cols: {data?.cols ?? 80}; --rows: {data?.rows ?? 30};"
  aria-hidden="true"
>{currentFrame}</pre>

<style>
  .ascii-player {
    font-family: "Ubuntu Mono", monospace;
    line-height: 1.15;
    color: white;
    background: black;
    margin: 0;
    padding: 0;
    width: 100vw;
    height: 100vh;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    white-space: pre;
    text-align: center;
    user-select: none;
    font-size: min(
      100vw / var(--cols, 80),
      100vh / (var(--rows, 30) * 1.15)
    );
  }
</style>
