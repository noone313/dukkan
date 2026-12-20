// FIX: small tests for ThemeButton/ThemeInput bare mode + unchanged default mode (no DOM needed)
import { describe, expect, it } from 'vitest';
import type { ReactElement } from 'react';
import { ThemeButton } from './button';
import { ThemeInput } from './input';

type RenderFn = (props: Record<string, unknown>, ref: null) => ReactElement<Record<string, unknown>>;
const renderButton = (props: Record<string, unknown>) => (ThemeButton as unknown as { render: RenderFn }).render(props, null);
const renderInput = (props: Record<string, unknown>) => (ThemeInput as unknown as { render: RenderFn }).render(props, null);

describe('ThemeButton', () => {
  it('bare outputs only caller className and no base classes', () => {
    const el = renderButton({ bare: true, className: 'h-12 px-6', disabled: true, children: 'Add' });
    expect(el.type).toBe('button');
    expect(el.props.className).toBe('h-12 px-6');
    expect(el.props.disabled).toBe(true);
    expect(el.props.children).toBe('Add');
  });

  it('default keeps base, variant and size classes', () => {
    const el = renderButton({ className: 'extra', children: 'Go' });
    const cls = el.props.className as string;
    expect(cls).toContain('inline-flex');
    expect(cls).toContain('bg-[var(--st-primary)]');
    expect(cls).toContain('h-10 px-4 text-sm');
    expect(cls).toContain('extra');
  });
});

describe('ThemeInput', () => {
  it('bare renders a single input with caller className only', () => {
    const el = renderInput({ bare: true, name: 'q', placeholder: 'Search', className: 'w-full bg-transparent', 'aria-label': 'Search' });
    expect(el.type).toBe('input');
    expect(el.props.className).toBe('w-full bg-transparent');
    expect(el.props.name).toBe('q');
    expect(el.props['aria-label']).toBe('Search');
  });

  it('default keeps wrapper, label and default styles', () => {
    const el = renderInput({ id: 'email', label: 'Email', error: 'Required', className: 'extra' });
    expect(el.type).toBe('div');
    expect(el.props.className).toContain('space-y-1.5');
    const children = el.props.children as ReactElement<Record<string, unknown>>[];
    const input = children[1]!;
    expect(input.props.className).toContain('h-10 w-full');
    expect(input.props.className).toContain('focus:ring-1');
    expect(input.props.className).toContain('border-red-500');
    expect(input.props.className).toContain('extra');
  });
});
