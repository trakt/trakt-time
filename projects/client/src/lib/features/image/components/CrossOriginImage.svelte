<script lang="ts">
  import { appendClassList } from "$lib/utils/actions/appendClassList";
  import {
    BLANK_POSTER,
    posterSource,
    toInitialPosterSrc,
  } from "../posterSource.ts";
  import { PLACEHOLDERS } from "$lib/utils/assets";
  import { iffy } from "$lib/utils/function/iffy";
  import { writable } from "$lib/utils/store/WritableSubject.ts";
  import type { ImageProps } from "./ImageProps";
  import { resolveEnvironmentUri } from "./resolveEnvironmentUri";

  const {
    alt,
    src,
    loading = "lazy",
    animate = true,
    onload: _onload,
    onerror: _onerror,
    classList = "",
    ...rest
  }: ImageProps = $props();

  const response = $derived(writable({ uri: src }));
  const isImageLoaded = $derived(writable(false));

  let lastSrc = iffy(() => src);

  $effect(() => {
    lastSrc = src;
  });

  const isPlaceholder = $derived(PLACEHOLDERS.includes(src));
  const isAwaitingLanguage = $derived(toInitialPosterSrc(src) === BLANK_POSTER);
</script>

<img
  {loading}
  class:image-loaded={$isImageLoaded}
  class:image-animation-enabled={animate}
  class:image-placeholder={isPlaceholder}
  use:appendClassList={classList}
  src={isAwaitingLanguage ? BLANK_POSTER : $response.uri}
  {@attach posterSource(src)}
  {alt}
  onerror={(ev) => {
    if (!isAwaitingLanguage) {
      resolveEnvironmentUri(lastSrc).then(response.set);
    }
    _onerror?.(ev);
  }}
  onload={function (ev) {
    const image = ev.currentTarget as HTMLImageElement;
    if (image.getAttribute("src") === BLANK_POSTER) return;

    setTimeout(() => {
      isImageLoaded.set(true);
    }, 100);
    _onload?.(ev);
  }}
  {...rest}
/>

<style>
  img.image-animation-enabled {
    transition: opacity calc(var(--transition-increment) * 2) ease-in-out;
    opacity: 0;

    &.image-loaded {
      opacity: 1;
    }
  }

  img {
    contain: content;

    text-indent: -8008135px;
  }

  img.image-placeholder {
    background-color: var(--color-card-background);
  }
</style>
