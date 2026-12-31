<script>
  import { SuperPlot } from "@supersolutions/super-plot-svelte";
  import { TYPES, specOf } from "../_shared/demo";

  let spec = $state(specOf("bar"));
  let dark = $state(false);
  let shown = $state(true);
  let picked = $state.raw(null);
  let exported = $state("");
  let plot = $state.raw(null);
</script>

<main>
  <h1 style="margin:0 0 12px;font-size:20px">Super Plot in Svelte</h1>
  <div class="row">
    {#each TYPES as t}
      <button aria-pressed={spec.type === t} onclick={() => (spec.type = t)}>{t}</button>
    {/each}
    <button aria-pressed={dark} onclick={() => (dark = !dark)}>dark</button>
    <button onclick={() => (exported = String(plot?.toSvg().startsWith("<svg")))}>export</button>
    <button onclick={() => (shown = !shown)}>remove</button>
  </div>
  <div class="card">
    {#if shown}
      <SuperPlot {spec} bind:plot theme={dark ? "dark" : "light"} onSelect={(e) => (picked = e)} style="height:100%" />
    {/if}
  </div>
  <p id="exported">{exported}</p>
  <pre>{picked ? JSON.stringify(picked.datum, null, 2) : "Click a bar or point."}</pre>
</main>
