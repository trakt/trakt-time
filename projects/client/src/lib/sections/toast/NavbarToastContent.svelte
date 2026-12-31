<script lang="ts">
  import { useNowPlaying } from "$lib/features/toast/useNowPlaying";
  import NavbarStateSetter from "$lib/sections/navbar/NavbarStateSetter.svelte";
  import NowPlayingContent from "$lib/sections/toast/_internal/NowPlayingContent.svelte";
  import { useCheckInEnd } from "$lib/sections/toast/_internal/useCheckInEnd";
  import { useCurrentUserNowWatching } from "$lib/sections/toast/_internal/useCurrentUserNowWatching";
  import { onMount } from "svelte";

  const { nowWatching } = useCurrentUserNowWatching();
  const { nowPlaying } = useNowPlaying();
  const { refreshHistoryOnEnd } = useCheckInEnd();

  onMount(() => {
    const unsubscribeNowWatching = nowWatching.subscribe((val) =>
      nowPlaying.next(val),
    );
    const unsubscribeCheckInEnd = refreshHistoryOnEnd(nowPlaying);

    return () => {
      unsubscribeNowWatching.unsubscribe();
      unsubscribeCheckInEnd.unsubscribe();
    };
  });
</script>

{#snippet toastActions()}
  {#if $nowPlaying}
    <NowPlayingContent nowPlaying={$nowPlaying} />
  {/if}
{/snippet}

<NavbarStateSetter toastActions={$nowPlaying ? toastActions : null} />
