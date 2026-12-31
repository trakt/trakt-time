<script lang="ts">
  import ConfirmationDialog from "$lib/components/dialogs/ConfirmationDialog.svelte";
  import { createConfirmationContext } from "./_internal/createConfirmationContext";

  const { children }: ChildrenProps = $props();

  const { activeConfirmation, hideConfirmation } = createConfirmationContext();
</script>

{@render children()}

{#if $activeConfirmation?.message}
  <ConfirmationDialog
    message={$activeConfirmation.message}
    detail={$activeConfirmation.detail}
    buttonText={$activeConfirmation.buttonText}
    cancelText={$activeConfirmation.cancelText}
    operation={$activeConfirmation.operation}
    onAction={(action) => {
      const confirmation = $activeConfirmation;
      if (!confirmation) return;

      if (action === "confirm") {
        confirmation.onConfirm();
      }

      if (action === "cancel") {
        confirmation.onCancel?.();
      }

      hideConfirmation();
    }}
  />
{/if}
