import { afterEach, describe, expect, test, vi } from 'vitest';
import Quill from '../../../src/core/quill.js';
import Toolbar from '../../../src/modules/toolbar.js';
import Clipboard from '../../../src/modules/clipboard.js';
import Keyboard from '../../../src/modules/keyboard.js';
import History from '../../../src/modules/history.js';
import Uploader from '../../../src/modules/uploader.js';
import Input from '../../../src/modules/input.js';
import UINode from '../../../src/modules/uiNode.js';
import Link from '../../../src/formats/link.js';
import Video from '../../../src/formats/video.js';
import { createRegistry } from '../__helpers__/factory.js';

const setup = () => {
  const container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = '<p>0123</p>';
  Quill.register(
    {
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
  // No theme: the toolbar's own handlers are used
  const quill = new Quill(container, {
    modules: { toolbar: [['link', 'video']] },
    registry: createRegistry([Link, Video]),
  });
  const toolbar = quill.getModule('toolbar') as Toolbar;
  const root = toolbar.container as HTMLElement;
  const link = root.querySelector('button.ql-link') as HTMLButtonElement;
  const video = root.querySelector('button.ql-video') as HTMLButtonElement;
  const getPrompt = () =>
    quill.container.querySelector('.ql-inline-prompt') as HTMLElement;
  const getInput = () => getPrompt().querySelector('input') as HTMLInputElement;
  return { quill, toolbar, link, video, getPrompt, getInput };
};

const press = (target: HTMLElement, key: string) => {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  );
};

describe('Inline prompt', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('link button opens an inline input instead of window.prompt', () => {
    const promptSpy = vi.spyOn(window, 'prompt');
    const { quill, link, getPrompt, getInput } = setup();
    quill.setSelection(1, 2);
    link.click();
    expect(promptSpy).not.toHaveBeenCalled();
    expect(getPrompt().classList.contains('ql-hidden')).toBe(false);
    expect(document.activeElement).toBe(getInput());
    expect(getInput().getAttribute('aria-label')).toEqual('Enter link URL');
  });

  test('Enter applies the link to the saved selection', () => {
    const { quill, link, getPrompt, getInput } = setup();
    quill.setSelection(1, 2);
    link.click();
    getInput().value = 'https://example.com';
    press(getInput(), 'Enter');
    expect(quill.getContents().ops).toEqual([
      { insert: '0' },
      { insert: '12', attributes: { link: 'https://example.com' } },
      { insert: '3\n' },
    ]);
    expect(getPrompt().classList.contains('ql-hidden')).toBe(true);
    expect(quill.getSelection()).toEqual({ index: 1, length: 2 });
  });

  test('Escape cancels and restores the selection', () => {
    const { quill, link, getPrompt, getInput } = setup();
    quill.setSelection(1, 2);
    link.click();
    getInput().value = 'https://example.com';
    press(getInput(), 'Escape');
    expect(quill.getText()).toEqual('0123\n');
    expect(quill.getContents().ops).toEqual([{ insert: '0123\n' }]);
    expect(getPrompt().classList.contains('ql-hidden')).toBe(true);
    expect(quill.getSelection()).toEqual({ index: 1, length: 2 });
  });

  test('empty value does nothing', () => {
    const { quill, link, getInput } = setup();
    quill.setSelection(1, 2);
    link.click();
    getInput().value = '   ';
    press(getInput(), 'Enter');
    expect(quill.getContents().ops).toEqual([{ insert: '0123\n' }]);
  });

  test('embed buttons without a handler use the inline input (block embed)', () => {
    const promptSpy = vi.spyOn(window, 'prompt');
    const { quill, video, getInput } = setup();
    quill.setSelection(2, 1);
    video.click();
    expect(promptSpy).not.toHaveBeenCalled();
    expect(getInput().getAttribute('aria-label')).toEqual('Enter video');
    getInput().value = 'http://localhost/video';
    press(getInput(), 'Enter');
    expect(quill.getContents().ops).toEqual([
      { insert: '01\n' },
      { insert: { video: 'http://localhost/video' } },
      { insert: '3\n' },
    ]);
  });

  test('blur closes without applying', () => {
    const { quill, link, getPrompt, getInput } = setup();
    quill.setSelection(1, 2);
    link.click();
    getInput().value = 'https://example.com';
    getInput().blur();
    expect(getPrompt().classList.contains('ql-hidden')).toBe(true);
    expect(quill.getContents().ops).toEqual([{ insert: '0123\n' }]);
  });

  test('reuses one prompt element', () => {
    const { quill, link, getInput } = setup();
    quill.setSelection(1, 2);
    link.click();
    press(getInput(), 'Escape');
    link.click();
    expect(quill.container.querySelectorAll('.ql-inline-prompt').length).toBe(
      1,
    );
  });
});
