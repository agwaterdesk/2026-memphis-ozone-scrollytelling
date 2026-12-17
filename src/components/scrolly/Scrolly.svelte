<script>
  // Active-step tracker (IntersectionObserver)
  let {
    value = $bindable(undefined),
    root = null,
    top = 0,
    bottom = 0,
    increments = 100,
    children,
  } = $props();

  let container;
  let ratios = $state([]);
  let observers = [];

  function mostInView() {
    let maxRatio = 0;
    let maxIndex;
    ratios.forEach((ratio, i) => {
      if (ratio > maxRatio) {
        maxRatio = ratio;
        maxIndex = i;
      }
    });
    value = maxRatio > 0 ? maxIndex : undefined;
  }

  function observe(nodes) {
    observers.forEach((o) => o.disconnect());
    observers = [];
    ratios = new Array(nodes.length).fill(0);

    const marginTop = top ? -top : 0;
    const marginBottom = bottom ? -bottom : 0;
    const rootMargin = `${marginTop}px 0px ${marginBottom}px 0px`;
    const thresholds = Array.from(
      { length: increments + 1 },
      (_, i) => i / increments
    );

    nodes.forEach((node, i) => {
      const io = new IntersectionObserver(
        ([entry]) => {
          ratios[i] = entry.isIntersecting ? entry.intersectionRatio : 0;
          mostInView();
        },
        { root, rootMargin, threshold: thresholds }
      );
      io.observe(node);
      observers.push(io);
    });
  }

  $effect(() => {
    if (!container) return;
    const nodes = Array.from(container.children);
    observe(nodes);
    return () => observers.forEach((o) => o.disconnect());
  });
</script>

<div bind:this={container} class="scrolly-steps">
  {@render children?.()}
</div>

<style>
  .scrolly-steps {
    position: relative;
  }
</style>
