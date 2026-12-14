import { describe, expect, test } from 'vitest';
import Quill from '../../../src/core/quill.js';
import Toolbar from '../../../src/modules/toolbar.js';
import SnowTheme from '../../../src/themes/snow.js';
import BubbleTheme from '../../../src/themes/bubble.js';
import Clipboard from '../../../src/modules/clipboard.js';
import Keyboard from '../../../src/modules/keyboard.js';
import History from '../../../src/modules/history.js';
import Uploader from '../../../src/modules/uploader.js';
import Input from '../../../src/modules/input.js';
import UINode from '../../../src/modules/uiNode.js';
import Bold from '../../../src/formats/bold.js';
import Italic from '../../../src/formats/italic.js';
import Link from '../../../src/formats/link.js';
import Header from '../../../src/formats/header.js';
import { createRegistry } from '../__helpers__/factory.js';

const setup = (
  toolbar: unknown = [
    ['bold', 'italic'],
    [{ header: [1, 2, false] }],
    ['link'],
  ],
  theme: 'snow' | 'bubble' = 'snow',
) => {
  const container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = '<p>0123</p>';
  Quill.register(
    {
      'themes/snow': SnowTheme,
      'themes/bubble': BubbleTheme,
      'modules/toolbar': Toolbar,
      'modules/clipboard': Clipboard,
      'modules/keyboard': Keyboard,
      'modules/history': History,
      'modules/uploader': Uploader,
      'modules/input': Input,
      'modules/uiNode': UINode,
    },
    true,
  );
  const quill = new Quill(container, {
    modules: { toolbar },
    theme,
    registry: createRegistry([Bold, Italic, Link, Header]),
  });
  const module = quill.getModule('toolbar') as Toolbar;
  const root = module.container as HTMLElement;
  const bold = root.querySelector('button.ql-bold') as HTMLElement;
  const italic = root.querySelector('button.ql-italic') as HTMLElement;
  const header = root.querySelector(
    '.ql-picker.ql-header .ql-picker-label',
  ) as HTMLElement;
  const link = root.querySelector('button.ql-link') as HTMLElement;
  return { quill, module, root, bold, italic, header, link };
};

const press = (key: string, options: KeyboardEventInit = {}) => {
  const target = document.activeElement as HTMLElement;
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...options,
  });
  target.dispatchEvent(event);
  return event;
};

const tabStops = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>('[tabindex="0"]')).filter(
    (el) => el.closest('.ql-picker-options') == null,
  );

describe('Toolbar keyboard navigation', () => {
  test('toolbar role', () => {
    const { root } = setup();
    expect(root.getAttribute('role')).toEqual('toolbar');
  });

  test('keeps a custom role', () => {
    const container = document.body.appendChild(document.createElement('div'));
    container.setAttribute('role', 'group');
    container.innerHTML = '<button class="ql-bold"></button>';
    setup({ container });
    expect(container.getAttribute('role')).toEqual('group');
  });

  test('only one tab stop, including pickers', () => {
    const { root, bold, italic, header, link } = setup();
    expect(tabStops(root)).toEqual([bold]);
    expect(italic.tabIndex).toEqual(-1);
    expect(header.tabIndex).toEqual(-1);
    expect(link.tabIndex).toEqual(-1);
  });

  test('arrow keys move focus and wrap', () => {
    const { root, bold, italic, header, link } = setup();
    bold.focus();
    const event = press('ArrowRight');
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(italic);
    press('ArrowRight');
    expect(document.activeElement).toBe(header);
    press('ArrowRight');
    expect(document.activeElement).toBe(link);
    press('ArrowRight');
    expect(document.activeElement).toBe(bold);
    press('ArrowLeft');
    expect(document.activeElement).toBe(link);
    expect(tabStops(root)).toEqual([link]);
  });

  test('Home and End', () => {
    const { bold, italic, link } = setup();
    italic.focus();
    press('End');
    expect(document.activeElement).toBe(link);
    press('Home');
    expect(document.activeElement).toBe(bold);
  });

  test('focusing a control makes it the tab stop', () => {
    const { root, header } = setup();
    header.focus();
    expect(tabStops(root)).toEqual([header]);
  });

  test('ignores other keys and modifiers', () => {
    const { bold } = setup();
    bold.focus();
    expect(press('ArrowDown').defaultPrevented).toBe(false);
    expect(press('ArrowRight', { shiftKey: true }).defaultPrevented).toBe(
      false,
    );
    expect(document.activeElement).toBe(bold);
  });

  test('leaves an open picker alone', () => {
    const { header } = setup();
    header.focus();
    press('Enter');
    expect(header.getAttribute('aria-expanded')).toEqual('true');
    expect(press('ArrowRight').defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(header);
  });

  test('works in bubble theme', () => {
    const { root, bold, italic } = setup(undefined, 'bubble');
    expect(tabStops(root)).toEqual([bold]);
    bold.focus();
    press('ArrowRight');
    expect(document.activeElement).toBe(italic);
  });
});

describe('Toolbar keyboard navigation with history controls', () => {
  test('skips disabled undo and redo and keeps one tab stop', () => {
    const { quill, root, bold } = setup([['undo', 'redo'], ['bold']]);
    const undo = root.querySelector('button.ql-undo') as HTMLButtonElement;
    expect(undo.disabled).toBe(true);
    expect(tabStops(root)).toEqual([bold]);

    quill.insertText(0, 'a', 'user');
    expect(undo.disabled).toBe(false);
    expect(undo.tabIndex).toEqual(-1);
    expect(tabStops(root)).toEqual([bold]);
    bold.focus();
    press('ArrowLeft');
    expect(document.activeElement).toBe(undo);

    // Undo held the tab stop; it moves to the first enabled control
    quill.history.undo();
    const redo = root.querySelector('button.ql-redo') as HTMLButtonElement;
    expect(undo.disabled).toBe(true);
    expect(undo.tabIndex).toEqual(-1);
    expect(tabStops(root)).toEqual([redo]);
  });
});
