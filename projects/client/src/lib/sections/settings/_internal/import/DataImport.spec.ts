import { createRateLimitHold } from '$lib/sections/settings/sync/rateLimitHold.ts';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { BehaviorSubject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import DataImport from './DataImport.svelte';

const { syncToTrakt } = vi.hoisted(() => ({ syncToTrakt: vi.fn() }));

vi.mock('svelte/transition', () => ({ slide: () => ({}) }));

vi.mock('$lib/sections/settings/import/syncToTrakt.ts', () => ({
  syncToTrakt,
}));

vi.mock('$lib/features/auth/stores/useUser.ts', () => ({
  useUser: () => ({
    user: new BehaviorSubject({ isVip: true }),
    limits: new BehaviorSubject(null),
  }),
}));

vi.mock('$lib/stores/useInvalidator.ts', () => ({
  useInvalidator: () => ({ invalidate: vi.fn() }),
}));

vi.mock('$lib/features/confirmation/useConfirm.ts', () => ({
  useConfirm: () => ({ confirm: () => vi.fn() }),
}));

const IMDB_RATINGS = [
  'Const,Your Rating,Date Rated,Title,Title Type,Year',
  'tt2543164,9,2024-10-25,Arrival,Movie,2016',
].join('\n');

const dropFiles = (container: HTMLElement, files: File[]) => {
  const zone = container.querySelector('.import-dropzone');
  if (!zone) throw new Error('No dropzone');

  return fireEvent(zone, new CustomEvent('files', { detail: { files } }));
};

const pressed = () =>
  screen.getByRole('button', { pressed: true }).textContent?.trim();

describe('DataImport', () => {
  it('offers the import that can read the file and reuses it', async () => {
    const { container } = render(DataImport);

    await dropFiles(container, [new File([IMDB_RATINGS], 'ratings.csv')]);
    const importAs = await screen.findByRole('button', {
      name: 'Import as IMDb',
    });

    expect(
      screen.getByText('This looks like a file for the IMDb import'),
    ).toBeTruthy();
    expect(
      screen.getByText('You picked TV Time, but we can read this file too.'),
    ).toBeTruthy();

    await fireEvent.click(importAs);

    expect(
      await screen.findByRole('button', { name: 'Start import' }),
    ).toBeTruthy();
    expect(pressed()).toBe('IMDb');
  });

  it('keeps the plain error when no import can read the file', async () => {
    const { container } = render(DataImport);

    await dropFiles(container, [new File(['hello,world\n1,2'], 'notes.csv')]);

    expect(
      await screen.findByText(/None of these files look like a TV Time export/),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Import as/ })).toBeNull();
  });

  it('says why the progress bar is still during a rate limit', async () => {
    syncToTrakt.mockReturnValue(new Promise(() => {}));
    const { container } = render(DataImport);
    await fireEvent.click(screen.getByRole('button', { name: 'IMDb' }));
    await dropFiles(container, [new File([IMDB_RATINGS], 'ratings.csv')]);
    await fireEvent.click(
      await screen.findByRole('button', { name: 'Start import' }),
    );
    const note = await screen.findByRole('status');
    expect(note.textContent?.trim()).toBe('');

    const hold = createRateLimitHold();
    hold.raise();
    await waitFor(() =>
      expect(note.textContent?.trim()).toBe(
        'Paused for a moment. Keep this tab open.',
      ),
    );

    hold.release();
    await waitFor(() => expect(note.textContent?.trim()).toBe(''));
  });
});
