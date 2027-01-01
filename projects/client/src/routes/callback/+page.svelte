<script lang="ts">
  import { getUserManager } from '$lib/features/auth/stores/userManager.ts';
  import { toLoginReturnPath } from '$lib/features/auth/toLoginReturnPath.ts';
  import { error as printError } from '$lib/utils/console/print.ts';
  import { setCacheBuster } from '$lib/utils/url/setCacheBuster.ts';
  import { UrlBuilder } from '$lib/utils/url/UrlBuilder.ts';
  import { onMount } from 'svelte';
  import { claimSigninCallback } from './_internal/claimSigninCallback.ts';

  const navigateTo = (path: string) => {
    const url = new URL(path, globalThis.window.location.origin);
    globalThis.window.location.replace(setCacheBuster(url));
  };

  onMount(() => {
    const manager = getUserManager();
    if (!manager || !claimSigninCallback()) return;

    manager
      .signinCallback()
      .then((user) =>
        navigateTo(toLoginReturnPath(user?.state) ?? UrlBuilder.home()),
      )
      .catch((error) => {
        printError('Error during sign-in callback:', error);
        navigateTo(UrlBuilder.home());
      });
  });
</script>

<style>
  :global(body) {
    display: none;
  }
</style>
