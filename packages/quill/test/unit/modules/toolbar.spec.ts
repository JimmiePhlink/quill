import { describe, expect, test } from 'vitest';
import Quill from '../../../src/core/quill.js';
import Toolbar, { addControls } from '../../../src/modules/toolbar.js';
import { normalizeHTML } from '../__helpers__/utils.js';
import SnowTheme from '../../../src/themes/snow.js';
import BubbleTheme from '../../../src/themes/bubble.js';
import Icons from '../../../src/ui/icons.js';
import Clipboard from '../../../src/modules/clipboard.js';
import Keyboard from '../../../src/modules/keyboard.js';
import History from '../../../src/modules/history.js';
import Uploader from '../../../src/modules/uploader.js';
import { createRegistry } from '../__helpers__/factory.js';
import Input from '../../../src/modules/input.js';
import { SizeClass } from '../../../src/formats/size.js';
import Bold from '../../../src/formats/bold.js';
import Link from '../../../src/formats/link.js';
import { AlignClass } from '../../../src/formats/align.js';
import UINode from '../../../src/modules/uiNode.js';

const createContainer = (html = '') => {
  const container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = normalizeHTML(html);
  return container;
};

describe('Toolbar', () => {
  describe('add controls', () => {
    test('single level', () => {
      const container = createContainer();
      addControls(container, ['bold', 'italic']);
      expect(container).toEqualHTML(`
        <span class="ql-formats">
          <button type="button" aria-label="Bold" class="ql-bold" aria-pressed="false"></button>
          <button type="button" aria-label="Italic" class="ql-italic" aria-pressed="false"></button>
        </span>
      `);
    });

    test('nested group', () => {
      const container = createContainer();
      addControls(container, [
        ['bold', 'italic'],
        ['underline', 'strike'],
      ]);
      expect(container).toEqualHTML(`
        <span class="ql-formats">
          <button type="button" aria-label="Bold" class="ql-bold" aria-pressed="false"></button>
          <button type="button" aria-label="Italic" class="ql-italic" aria-pressed="false"></button>
        </span>
        <span class="ql-formats">
          <button type="button" aria-label="Underline" class="ql-underline" aria-pressed="false"></button>
          <button type="button" aria-label="Strikethrough" class="ql-strike" aria-pressed="false"></button>
        </span>
      `);
    });

    test('button value', () => {
      const container = createContainer();
      addControls(container, ['bold', { header: '2' }]);
      expect(container).toEqualHTML(`
        <span class="ql-formats">
          <button type="button" aria-label="Bold" class="ql-bold" aria-pressed="false"></button>
          <button type="button" aria-label="Heading 2" class="ql-header" aria-pressed="false" value="2"></button>
        </span>
      `);
    });

    test('select', () => {
      const container = createContainer();
      addControls(container, [{ size: ['10px', false, '18px', '32px'] }]);
      expect(container).toEqualHTML(`
        <span class="ql-formats">
          <select class="ql-size">
            <option value="10px"></option>
            <option selected="selected"></option>
            <option value="18px"></option>
            <option value="32px"></option>
          </select>
        </span>
      `);
    });

    test('everything', () => {
      const container = createContainer();
      addControls(container, [
        [
          { font: [false, 'sans-serif', 'monospace'] },
          { size: ['10px', false, '18px', '32px'] },
        ],
        ['bold', 'italic', 'underline', 'strike'],
        [
          { list: 'ordered' },
          { list: 'bullet' },
          { align: [false, 'center', 'right', 'justify'] },
        ],
        ['link', 'image'],
      ]);
      expect(container).toEqualHTML(`
        <span class="ql-formats">
          <select class="ql-font">
            <option selected="selected"></option>
            <option value="sans-serif"></option>
            <option value="monospace"></option>
          </select>
          <select class="ql-size">
            <option value="10px"></option>
            <option selected="selected"></option>
            <option value="18px"></option>
            <option value="32px"></option>
          </select>
        </span>
        <span class="ql-formats">
          <button type="button" aria-label="Bold" class="ql-bold" aria-pressed="false"></button>
          <button type="button" aria-label="Italic" class="ql-italic" aria-pressed="false"></button>
          <button type="button" aria-label="Underline" class="ql-underline" aria-pressed="false"></button>
          <button type="button" aria-label="Strikethrough" class="ql-strike" aria-pressed="false"></button>
        </span>
        <span class="ql-formats">
          <button type="button" aria-label="Numbered list" class="ql-list" value="ordered" aria-pressed="false"></button>
          <button type="button" aria-label="Bulleted list" class="ql-list" value="bullet" aria-pressed="false"></button>
          <select class="ql-align">
            <option selected="selected"></option>
            <option value="center"></option>
            <option value="right"></option>
            <option value="justify"></option>
          </select>
        </span>
        <span class="ql-formats">
          <button type="button" aria-label="Link" class="ql-link" aria-pressed="false"></button>
          <button type="button" aria-label="Image" class="ql-image" aria-pressed="false"></button>
        </span>
      `);
    });
  });

  describe('active', () => {
    const setup = () => {
      const container = createContainer(
        `
        <p>0123</p>
        <p><strong>5678</strong></p>
        <p><a href="http://quilljs.com/">0123</a></p>
        <p class="ql-align-center">5678</p>
        <p><span class="ql-size-small">01</span><span class="ql-size-large">23</span></p>
      `,
      );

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
        modules: {
          toolbar: [
            ['bold', 'link'],
            [{ size: ['small', false, 'large'] }],
            [{ align: '' }, { align: 'center' }],
          ],
        },
        theme: 'snow',
        registry: createRegistry([SizeClass, Bold, AlignClass, Link]),
      });
      return { container, quill };
    };

    test('toggle button', () => {
      const { container, quill } = setup();
      const boldButton = container.parentNode?.querySelector(
        'button.ql-bold',
      ) as HTMLButtonElement;
      quill.setSelection(7);
      expect(boldButton.classList.contains('ql-active')).toBe(true);
      expect(boldButton.getAttribute('aria-pressed')).toBe('true');
      quill.setSelection(2);
      expect(boldButton.classList.contains('ql-active')).toBe(false);
      expect(boldButton.getAttribute('aria-pressed')).toBe('false');
    });

    test('link', () => {
      const { container, quill } = setup();
      const linkButton = container.parentNode?.querySelector(
        'button.ql-link',
      ) as HTMLButtonElement;
      quill.setSelection(12);
      expect(linkButton.classList.contains('ql-active')).toBe(true);
      expect(linkButton.getAttribute('aria-pressed')).toBe('true');
      quill.setSelection(2);
      expect(linkButton.classList.contains('ql-active')).toBe(false);
      expect(linkButton.getAttribute('aria-pressed')).toBe('false');
    });

    test('dropdown', () => {
      const { container, quill } = setup();
      const sizeSelect = container.parentNode?.querySelector(
        'select.ql-size',
      ) as HTMLSelectElement;
      quill.setSelection(21);
      expect(sizeSelect.selectedIndex).toEqual(0);
      quill.setSelection(23);
      expect(sizeSelect.selectedIndex).toEqual(2);
      quill.setSelection(21, 2);
      expect(sizeSelect.selectedIndex).toBeLessThan(0);
      quill.setSelection(2);
      expect(sizeSelect.selectedIndex).toEqual(1);
    });

    test('custom button', () => {
      const { container, quill } = setup();
      const centerButton = container.parentNode?.querySelector(
        'button.ql-align[value="center"]',
      ) as HTMLButtonElement;
      const leftButton = container.parentNode?.querySelector(
        'button.ql-align[value]',
      ) as HTMLButtonElement;
      quill.setSelection(17);
      expect(centerButton.classList.contains('ql-active')).toBe(true);
      expect(leftButton.classList.contains('ql-active')).toBe(false);
      expect(centerButton.getAttribute('aria-pressed')).toBe('true');
      expect(leftButton.getAttribute('aria-pressed')).toBe('false');
      quill.setSelection(2);
      expect(centerButton.classList.contains('ql-active')).toBe(false);
      expect(leftButton.classList.contains('ql-active')).toBe(true);
      expect(centerButton.getAttribute('aria-pressed')).toBe('false');
      expect(leftButton.getAttribute('aria-pressed')).toBe('true');
      quill.blur();
      expect(centerButton.classList.contains('ql-active')).toBe(false);
      expect(leftButton.classList.contains('ql-active')).toBe(false);
      expect(centerButton.getAttribute('aria-pressed')).toBe('false');
      expect(leftButton.getAttribute('aria-pressed')).toBe('false');
    });

    test('update on format', () => {
      const { container, quill } = setup();
      const boldButton = container?.parentNode?.querySelector('button.ql-bold');
      quill.setSelection(1, 2);
      expect(boldButton?.classList.contains('ql-active')).toBe(false);
      quill.format('bold', true, 'user');
      expect(boldButton?.classList.contains('ql-active')).toBe(true);
    });
  });
  describe('undo and redo', () => {
    const setup = (theme: 'snow' | 'bubble' = 'snow') => {
      const container = createContainer('<p>0123</p>');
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
        modules: { toolbar: [['undo', 'redo', 'bold']] },
        theme,
        registry: createRegistry([Bold]),
      });
      const root = quill.getModule('toolbar') as Toolbar;
      const find = (format: string) =>
        root.container?.querySelector(
          `button.ql-${format}`,
        ) as HTMLButtonElement;
      return {
        container,
        quill,
        undo: find('undo'),
        redo: find('redo'),
        bold: find('bold'),
      };
    };

    test.each(['snow', 'bubble'] as const)(
      'renders icons in %s theme',
      (theme) => {
        const { undo, redo } = setup(theme);
        expect(undo.innerHTML).toEqual(Icons.undo);
        expect(redo.innerHTML).toEqual(Icons.redo);
        expect(undo.getAttribute('aria-label')).toEqual('Undo');
        expect(redo.getAttribute('aria-label')).toEqual('Redo');
      },
    );

    test('undo and redo a format change', () => {
      const { quill, undo, redo, bold } = setup();
      quill.setSelection(1, 2);
      bold.click();
      expect(quill.root).toEqualHTML('<p>0<strong>12</strong>3</p>');
      undo.click();
      expect(quill.root).toEqualHTML('<p>0123</p>');
      redo.click();
      expect(quill.root).toEqualHTML('<p>0<strong>12</strong>3</p>');
    });

    test('undo and redo text changes', () => {
      const { quill, undo, redo } = setup();
      quill.insertText(4, '45', 'user');
      expect(quill.getText()).toEqual('012345\n');
      undo.click();
      expect(quill.getText()).toEqual('0123\n');
      redo.click();
      expect(quill.getText()).toEqual('012345\n');
    });

    test('no-op when history is empty', () => {
      const { quill, undo, redo } = setup();
      undo.click();
      redo.click();
      expect(quill.getText()).toEqual('0123\n');
    });

    test('disabled when there is nothing to undo or redo', () => {
      const { quill, undo, redo } = setup();
      expect(undo.disabled).toBe(true);
      expect(redo.disabled).toBe(true);
      expect(undo.getAttribute('aria-disabled')).toEqual('true');
      expect(undo.hasAttribute('aria-pressed')).toBe(false);

      quill.insertText(4, '45', 'user');
      expect(undo.disabled).toBe(false);
      expect(undo.getAttribute('aria-disabled')).toEqual('false');
      expect(redo.disabled).toBe(true);

      undo.click();
      expect(undo.disabled).toBe(true);
      expect(redo.disabled).toBe(false);

      redo.click();
      expect(undo.disabled).toBe(false);
      expect(redo.disabled).toBe(true);

      undo.click();
      quill.insertText(0, 'a', 'user');
      expect(undo.disabled).toBe(false);
      expect(redo.disabled).toBe(true);
    });

    test('custom handlers are never disabled', () => {
      const container = createContainer('<p>0123</p>');
      const quill = new Quill(container, {
        modules: {
          toolbar: {
            container: [['undo', 'redo']],
            handlers: { undo: () => {} },
          },
        },
        theme: 'snow',
        registry: createRegistry([Bold]),
      });
      const toolbar = quill.getModule('toolbar') as Toolbar;
      const undo = toolbar.container?.querySelector(
        'button.ql-undo',
      ) as HTMLButtonElement;
      const redo = toolbar.container?.querySelector(
        'button.ql-redo',
      ) as HTMLButtonElement;
      quill.setSelection(0);
      expect(undo.disabled).toBe(false);
      expect(redo.disabled).toBe(true);
    });

    test('custom handlers override the defaults', () => {
      const container = createContainer('<p>0123</p>');
      const calls: string[] = [];
      const quill = new Quill(container, {
        modules: {
          toolbar: {
            container: [['undo']],
            handlers: { undo: () => calls.push('undo') },
          },
        },
        theme: 'snow',
        registry: createRegistry([Bold]),
      });
      quill.insertText(4, '45', 'user');
      const toolbar = quill.getModule('toolbar') as Toolbar;
      (
        toolbar.container?.querySelector('button.ql-undo') as HTMLButtonElement
      ).click();
      expect(calls).toEqual(['undo']);
      expect(quill.getText()).toEqual('012345\n');
    });
  });
});
