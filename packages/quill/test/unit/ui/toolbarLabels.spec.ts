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
import { AlignClass } from '../../../src/formats/align.js';
import ListItem, { ListContainer } from '../../../src/formats/list.js';
import {
  LABELS,
  formatShortcut,
  getLabel,
  getTitle,
} from '../../../src/ui/toolbar-labels.js';
import { createRegistry } from '../__helpers__/factory.js';

const isMac = /Mac/i.test(navigator.platform);

const setup = (
  toolbar: unknown,
  theme: 'snow' | 'bubble' | undefined = 'snow',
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
    registry: createRegistry([
      Bold,
      Italic,
      Link,
      Header,
      AlignClass,
      ListContainer,
      ListItem,
    ]),
  });
  const root = (quill.getModule('toolbar') as Toolbar).container as HTMLElement;
  return { quill, root };
};

describe('Toolbar labels', () => {
  test('getLabel', () => {
    expect(getLabel('bold')).toEqual('Bold');
    expect(getLabel('header', '2')).toEqual('Heading 2');
    expect(getLabel('header', null, true)).toEqual('Heading');
    expect(getLabel('align', '')).toEqual('Align left');
    expect(getLabel('align', null, true)).toEqual('Alignment');
    expect(getLabel('list', 'ordered')).toEqual('Numbered list');
    expect(getLabel('custom')).toEqual('custom');
    expect(getLabel('custom', 'x')).toEqual('custom: x');
  });

  test('formatShortcut', () => {
    expect(formatShortcut('B')).toEqual(isMac ? '⌘B' : 'Ctrl+B');
    expect(formatShortcut('Shift+Z')).toEqual(isMac ? '⌘⇧Z' : 'Ctrl+Shift+Z');
  });

  test('getTitle adds shortcuts only where one is bound', () => {
    expect(getTitle('bold')).toEqual(`Bold (${formatShortcut('B')})`);
    expect(getTitle('undo')).toEqual(`Undo (${formatShortcut('Z')})`);
    expect(getTitle('header', '1')).toEqual('Heading 1');
    expect(getTitle('link')).toEqual('Link');
    expect(getTitle('link', null, false, 'K')).toEqual(
      `Link (${formatShortcut('K')})`,
    );
  });

  test('buttons and pickers get labels and tooltips', () => {
    const { root } = setup([
      ['bold', 'italic', 'link'],
      [{ header: '1' }, { list: 'ordered' }],
      [{ align: [] }],
    ]);
    const bold = root.querySelector('button.ql-bold') as HTMLElement;
    expect(bold.getAttribute('aria-label')).toEqual('Bold');
    expect(bold.getAttribute('title')).toEqual(getTitle('bold'));
    const header = root.querySelector('button.ql-header') as HTMLElement;
    expect(header.getAttribute('aria-label')).toEqual('Heading 1');
    expect(header.getAttribute('title')).toEqual('Heading 1');
    const list = root.querySelector('button.ql-list') as HTMLElement;
    expect(list.getAttribute('aria-label')).toEqual('Numbered list');

    const picker = root.querySelector('.ql-picker.ql-align') as HTMLElement;
    expect(picker.getAttribute('title')).toEqual('Alignment');
    const label = picker.querySelector('.ql-picker-label') as HTMLElement;
    expect(label.getAttribute('aria-label')).toEqual('Alignment');
  });

  test('snow adds its link shortcut to the tooltip', () => {
    const { root } = setup([['link']], 'snow');
    const link = root.querySelector('button.ql-link') as HTMLElement;
    expect(link.getAttribute('title')).toEqual(`Link (${formatShortcut('K')})`);
  });

  test('bubble has no link shortcut', () => {
    const { root } = setup([['link']], 'bubble');
    const link = root.querySelector('button.ql-link') as HTMLElement;
    expect(link.getAttribute('title')).toEqual('Link');
  });

  test('keeps labels and titles from custom toolbar HTML', () => {
    const toolbar = document.body.appendChild(document.createElement('div'));
    toolbar.innerHTML =
      '<button class="ql-bold" aria-label="Gras" title="Gras!"></button><button class="ql-italic"></button>';
    setup({ container: toolbar });
    const bold = toolbar.querySelector('.ql-bold') as HTMLElement;
    expect(bold.getAttribute('aria-label')).toEqual('Gras');
    expect(bold.getAttribute('title')).toEqual('Gras!');
    const italic = toolbar.querySelector('.ql-italic') as HTMLElement;
    expect(italic.getAttribute('aria-label')).toEqual('Italic');
    expect(italic.getAttribute('title')).toEqual(getTitle('italic'));
  });

  test('labels can be localized', () => {
    const original = LABELS.bold;
    LABELS.bold = 'Gras';
    try {
      const { root } = setup([['bold']]);
      const bold = root.querySelector('button.ql-bold') as HTMLElement;
      expect(bold.getAttribute('aria-label')).toEqual('Gras');
      expect(bold.getAttribute('title')).toEqual(
        `Gras (${formatShortcut('B')})`,
      );
    } finally {
      LABELS.bold = original;
    }
  });
});
