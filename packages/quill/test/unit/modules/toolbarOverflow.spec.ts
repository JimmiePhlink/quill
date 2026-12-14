import { afterEach, describe, expect, test, vi } from 'vitest';
import Quill from '../../../src/core/quill.js';
import Toolbar from '../../../src/modules/toolbar.js';
import SnowTheme from '../../../src/themes/snow.js';
import Clipboard from '../../../src/modules/clipboard.js';
import Keyboard from '../../../src/modules/keyboard.js';
import History from '../../../src/modules/history.js';
import Uploader from '../../../src/modules/uploader.js';
import Input from '../../../src/modules/input.js';
import UINode from '../../../src/modules/uiNode.js';
import Bold from '../../../src/formats/bold.js';
import Italic from '../../../src/formats/italic.js';
import Underline from '../../../src/formats/underline.js';
import Strike from '../../../src/formats/strike.js';
import Link from '../../../src/formats/link.js';
import Blockquote from '../../../src/formats/blockquote.js';
import CodeBlock from '../../../src/formats/code.js';
import Icons from '../../../src/ui/icons.js';
import { createRegistry } from '../__helpers__/factory.js';

// Fixed sizes so layout doesn't depend on theme CSS: 24px per button,
// 8px gap after each group
const style = document.createElement('style');
style.textContent = `
  .overflow-test .ql-toolbar { padding: 0; }
  .overflow-test .ql-formats { display: inline-block; margin: 0 8px 0 0; vertical-align: top; }
  .overflow-test button { display: inline-block; width: 24px; height: 24px; padding: 0; border: 0; margin: 0; vertical-align: top; }
  .overflow-test button svg { width: 18px; height: 18px; }
  .overflow-test .ql-overflow-menu { position: absolute; }
  .overflow-test .ql-overflow-menu .ql-formats { display: block; }
`;
document.head.appendChild(style);

const GROUPS = [
  ['bold', 'italic'],
  ['underline', 'strike'],
  ['blockquote', 'code-block'],
  ['link'],
];

const setup = (width: number, overflow = true) => {
  const wrapper = document.body.appendChild(document.createElement('div'));
  wrapper.classList.add('overflow-test');
  wrapper.style.width = `${width}px`;
  const container = wrapper.appendChild(document.createElement('div'));
  container.innerHTML = '<p>0123</p>';
  Quill.register(
    {
      'themes/snow': SnowTheme,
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
    modules: { toolbar: { container: GROUPS, overflow } },
    theme: 'snow',
    registry: createRegistry([
      Bold,
      Italic,
      Underline,
      Strike,
      Link,
      Blockquote,
      CodeBlock,
    ]),
  });
  const toolbar = quill.getModule('toolbar') as Toolbar;
  const root = toolbar.container as HTMLElement;
  const more = root.querySelector('button.ql-more') as HTMLButtonElement;
  const overflowGroup = root.querySelector('.ql-overflow') as HTMLElement;
  const menu = root.querySelector('.ql-overflow-menu') as HTMLElement;
  const visibleFormats = () =>
    Array.from(root.children)
      .filter((node) => node !== overflowGroup)
      .map((node) =>
        Array.from(node.querySelectorAll('button')).map((b) => b.className),
      );
  const menuFormats = () =>
    Array.from(menu.children).map((node) =>
      Array.from(node.querySelectorAll('button')).map((b) => b.className),
    );
  return {
    quill,
    toolbar,
    wrapper,
    root,
    more,
    overflowGroup,
    menu,
    visibleFormats,
    menuFormats,
  };
};

const classes = (groups: string[][]) =>
  groups.map((group) => group.map((format) => `ql-${format}`));

describe('Toolbar overflow', () => {
  afterEach(() => {
    document.querySelectorAll('.overflow-test').forEach((node) => {
      node.remove();
    });
  });

  test('off by default', () => {
    const { root } = setup(100, false);
    expect(root.querySelector('.ql-more')).toBeNull();
  });

  test('hidden when everything fits', () => {
    const { overflowGroup, visibleFormats, menuFormats } = setup(600);
    expect(overflowGroup.style.display).toEqual('none');
    expect(visibleFormats()).toEqual(classes(GROUPS));
    expect(menuFormats()).toEqual([]);
  });

  test('moves trailing groups into the menu', () => {
    // 2 groups (2 * 56px) plus the more button (24px + 8px) fit in 150px
    const { more, overflowGroup, visibleFormats, menuFormats } = setup(150);
    expect(overflowGroup.style.display).toEqual('');
    expect(more.getAttribute('aria-label')).toEqual('More');
    expect(more.innerHTML).toEqual(Icons.more);
    expect(visibleFormats()).toEqual(classes(GROUPS.slice(0, 2)));
    expect(menuFormats()).toEqual(classes(GROUPS.slice(2)));
  });

  test('keeps at least one group visible', () => {
    const { visibleFormats, menuFormats } = setup(30);
    expect(visibleFormats()).toEqual(classes(GROUPS.slice(0, 1)));
    expect(menuFormats()).toEqual(classes(GROUPS.slice(1)));
  });

  test('re-layout restores groups in order when wider', () => {
    const { toolbar, wrapper, overflowGroup, visibleFormats, menuFormats } =
      setup(150);
    wrapper.style.width = '600px';
    toolbar.overflow?.layout();
    expect(overflowGroup.style.display).toEqual('none');
    expect(visibleFormats()).toEqual(classes(GROUPS));
    expect(menuFormats()).toEqual([]);
  });

  test('responds to resizing', async () => {
    const { wrapper, menuFormats } = setup(600);
    expect(menuFormats()).toEqual([]);
    wrapper.style.width = '150px';
    await vi.waitFor(() => {
      expect(menuFormats()).toEqual(classes(GROUPS.slice(2)));
    });
  });

  test('more button toggles the menu', () => {
    const { more, overflowGroup } = setup(150);
    more.click();
    expect(overflowGroup.classList.contains('ql-expanded')).toBe(true);
    expect(more.getAttribute('aria-expanded')).toEqual('true');
    more.click();
    expect(overflowGroup.classList.contains('ql-expanded')).toBe(false);
    expect(more.getAttribute('aria-expanded')).toEqual('false');
  });

  test('Escape closes the menu and focuses the button', () => {
    const { more, menu, overflowGroup } = setup(150);
    more.click();
    const blockquote = menu.querySelector('.ql-blockquote') as HTMLElement;
    blockquote.focus();
    blockquote.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    expect(overflowGroup.classList.contains('ql-expanded')).toBe(false);
    expect(document.activeElement).toBe(more);
  });

  test('clicking outside closes the menu', () => {
    const { more, overflowGroup, quill } = setup(150);
    more.click();
    quill.root.click();
    expect(overflowGroup.classList.contains('ql-expanded')).toBe(false);
  });

  test('controls in the menu still work', () => {
    const { quill, more, menu } = setup(150);
    quill.setSelection(1, 2);
    more.click();
    (menu.querySelector('.ql-blockquote') as HTMLElement).click();
    expect(quill.getFormat(1, 2)).toEqual({ blockquote: true });
  });
});

describe('Toolbar overflow keyboard navigation', () => {
  afterEach(() => {
    document.querySelectorAll('.overflow-test').forEach((node) => {
      node.remove();
    });
  });

  test('skips controls in a closed menu and includes them when open', () => {
    const { toolbar, more, menu } = setup(150);
    const hidden = Array.from(menu.querySelectorAll('button'));
    expect(hidden.length).toBeGreaterThan(0);
    let controls = toolbar.getFocusableControls();
    expect(controls[controls.length - 1]).toBe(more);
    hidden.forEach((button) => {
      expect(controls.includes(button)).toBe(false);
    });

    more.click();
    controls = toolbar.getFocusableControls();
    expect(controls.slice(-hidden.length)).toEqual(hidden);
    hidden.forEach((button) => {
      expect(button.tabIndex).toEqual(-1);
    });
  });

  test('tab stop leaves the menu when it closes', () => {
    const { toolbar, more, menu, root } = setup(150);
    more.click();
    const blockquote = menu.querySelector('.ql-blockquote') as HTMLElement;
    blockquote.focus();
    expect(toolbar.tabStop).toBe(blockquote);
    more.click();
    expect(toolbar.tabStop).not.toBe(blockquote);
    expect(root.querySelectorAll('[tabindex="0"]').length).toEqual(1);
  });
});
