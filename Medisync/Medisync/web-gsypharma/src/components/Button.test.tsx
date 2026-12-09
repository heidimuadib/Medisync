import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Button } from './Button';
import buttonCss from './Button.css?raw';

describe('Button — tokens', () => {
  it('T-TOK-06: primary button has a visible :focus-visible ring in the stylesheet', () => {
    expect(buttonCss).toMatch(/:focus-visible/);
    expect(buttonCss).toMatch(/outline:[^;]*#3b82f6|outline:[^;]*2px/);
    expect(buttonCss).not.toMatch(/outline:\s*none/);
  });

  it('T-TOK-03/04: primary button is solid blue, no gradient, no glass', () => {
    expect(buttonCss).not.toMatch(/linear-gradient|radial-gradient|backdrop-filter/);
    render(<Button variant="primary">Register</Button>);
    const btn = screen.getByRole('button', { name: 'Register' });
    const style = getComputedStyle(btn);
    expect(style.backgroundColor).toBe('rgb(59, 130, 246)');
    expect(style.backgroundImage).toBe('none');
  });

  it('T-TOK-04: the glass variant is gone — it renders as a solid button', () => {
    // 'glass' stays accepted so existing callers keep compiling, but it must
    // render exactly like the solid secondary button: white, no blur.
    render(<Button variant="glass">Legacy</Button>);
    const btn = screen.getByRole('button', { name: 'Legacy' });
    expect(btn.className).not.toMatch(/btn-glass/);
    expect(getComputedStyle(btn).backgroundColor).toBe('rgb(255, 255, 255)');
  });
});
