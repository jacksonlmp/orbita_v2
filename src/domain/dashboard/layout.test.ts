import { describe, expect, it } from 'vitest';
import { DEFAULT_LAYOUT, mergeLayout } from './layout';

describe('dashboard layout', () => {
  it('uses the default when nothing was saved', () => {
    expect(mergeLayout(null)).toBe(DEFAULT_LAYOUT);
  });

  it('keeps the saved order and appends widgets that are missing', () => {
    const layout = mergeLayout({
      widgets: [
        { id: 'calendar', visible: false, size: 12 },
        { id: 'banner', visible: true, size: 6 },
      ],
    });
    expect(layout.widgets.slice(0, 2).map((widget) => widget.id)).toEqual(['calendar', 'banner']);
    expect(layout.widgets).toHaveLength(DEFAULT_LAYOUT.widgets.length);
    expect(layout.banner).toEqual(DEFAULT_LAYOUT.banner);
  });
});
