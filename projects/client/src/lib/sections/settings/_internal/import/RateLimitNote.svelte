<script lang="ts">
  import * as m from "$lib/features/i18n/messages.ts";
  import { isWaitingOnRateLimit } from "$lib/sections/settings/sync/rateLimitHold.ts";
</script>

<div class="rate-limit-note">
  <span class="rate-limit-note-sizer" aria-hidden="true">
    {m.import_status_rate_limited()}
  </span>
  <p role="status" aria-live="polite">
    {$isWaitingOnRateLimit ? m.import_status_rate_limited() : ""}
  </p>
</div>

<style>
  .rate-limit-note {
    display: grid;
  }

  .rate-limit-note > * {
    grid-area: 1 / 1;
    margin: 0;

    color: var(--color-text-secondary);
    font-size: 0.8125rem;
  }

  .rate-limit-note-sizer {
    visibility: hidden;
  }
</style>
