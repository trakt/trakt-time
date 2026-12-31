import { render, screen } from '@testing-library/svelte';
import { BehaviorSubject } from 'rxjs';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import ConfirmationProvider from './ConfirmationProvider.svelte';

const state = vi.hoisted(() => ({
  onCancel: vi.fn(),
}));

vi.mock('./_internal/createConfirmationContext', () => ({
  createConfirmationContext: () => {
    const activeConfirmation = new BehaviorSubject<unknown>({
      message: 'Remove this?',
      buttonText: 'Remove',
      cancelText: 'Keep',
      operation: 'destructive',
      onConfirm: () => {},
      onCancel: state.onCancel,
    });

    return {
      activeConfirmation,
      hideConfirmation: () => activeConfirmation.next(null),
    };
  },
}));

describe('ConfirmationProvider', () => {
  it('should ignore a second click while the dialog is closing', () => {
    const errors: unknown[] = [];
    const collect = (event: ErrorEvent) => errors.push(event.error);
    window.addEventListener('error', collect);
    render(ConfirmationProvider, {
      props: {
        children: createRawSnippet(() => ({ render: () => '<i></i>' })),
      },
    });
    const cancel = screen.getByRole('button', { name: 'Keep', hidden: true });

    cancel.click();
    cancel.click();
    window.removeEventListener('error', collect);

    expect(errors).toEqual([]);
    expect(state.onCancel).toHaveBeenCalledOnce();
  });
});
