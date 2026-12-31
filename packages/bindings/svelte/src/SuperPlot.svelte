<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 SUPER SOLUTION LABS INC -->
<script>
  import { onMount } from "svelte";
  import { mountPlot } from "@supersolutions/super-plot-web/base";

  // A thin binding over the web mount. `bind:plot` gives you the chart itself.
  let { spec, class: name, style, plot = $bindable(null), ...options } = $props();

  let host;
  let handle = $state.raw(null);
  // Snapshots follow deep changes of `$state` values, and stay the same object while nothing in them changed.
  const drawn = $derived($state.snapshot(spec));
  const hidden = $derived($state.snapshot(options.hidden));
  const sync = $derived($state.snapshot(options.sync));
  const toolbar = $derived($state.snapshot(options.toolbar));

  // Every prop is read here, so a change to any of them is seen.
  const current = () => ({ ...options, hidden, sync, toolbar, spec: drawn });

  onMount(() => {
    handle = mountPlot(host, current());
    plot = handle.plot;
    return () => {
      handle.destroy();
      handle = null;
      plot = null;
    };
  });

  $effect(() => {
    const next = current();
    handle?.update(next);
  });
</script>

<div bind:this={host} class={name} {style}></div>
