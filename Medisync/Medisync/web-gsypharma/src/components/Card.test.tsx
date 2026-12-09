import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Card } from './Card';
import cardCss from './Card.css?raw';

describe('Card — tokens', () => {
  it('T-TOK-04: Card has no glass class, no blur, no gradient', () => {
    expect(cardCss).not.toMatch(/backdrop-filter|linear-gradient|radial-gradient/);
    expect(cardCss).not.toMatch(/glass-panel/);
    render(<Card>Contents</Card>);
    const el = screen.getByText('Contents');
    expect(el.className).not.toMatch(/glass-panel/);
    expect(el.className).not.toMatch(/card-glow/);
    const style = getComputedStyle(el);
    expect(style.backgroundColor).toBe('rgb(255, 255, 255)');
    // jsdom reports an unset backdrop-filter as 'none'
    expect(style.backdropFilter ?? '').toBe('none');
  });

  it('T-TOK-05: Card has no glow hover', () => {
    expect(cardCss).not.toMatch(/card-glow|box-shadow:[^;]*rgba\(59,\s*130,\s*246,\s*0\.15\)/);
    render(<Card glowOnHover>Contents</Card>);
    expect(screen.getByText('Contents').className).not.toMatch(/card-glow/);
  });
});
