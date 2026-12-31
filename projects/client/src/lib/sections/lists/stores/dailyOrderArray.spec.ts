import { firstValueFrom, of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { dailyOrderArray } from './dailyOrderArray.ts';

const items = [{ id: 1 }, { id: 2 }];

const order = () =>
  firstValueFrom(of(items).pipe(dailyOrderArray('order', (item) => item.id)));

describe('dailyOrderArray', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('should keep the order saved earlier today', async () => {
    const today = new Date().setHours(0, 0, 0, 0);
    localStorage.setItem('order', JSON.stringify({ [today]: [2, 1] }));

    expect(await order()).toEqual([{ id: 2 }, { id: 1 }]);
  });

  it('should use the source order when the saved value is damaged', async () => {
    localStorage.setItem('order', '{');

    expect(await order()).toEqual(items);
  });
});
