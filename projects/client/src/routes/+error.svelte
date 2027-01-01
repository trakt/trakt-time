<script lang="ts">
  import { page } from "$app/state";
  import Error404Page from "$lib/pages/errors/Error404Page.svelte";
  import UnexpectedErrorPage from "$lib/pages/errors/UnexpectedErrorPage.svelte";
</script>

{#if page.status === 404}
  <Error404Page />
{:else}
  <UnexpectedErrorPage />
{/if}
