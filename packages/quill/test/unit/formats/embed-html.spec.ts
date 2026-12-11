import Delta from 'quill-delta';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import Editor from '../../../src/core/editor.js';
import Formula from '../../../src/formats/formula.js';
import Video from '../../../src/formats/video.js';
import {
  createScroll as baseCreateScroll,
  createRegistry,
} from '../__helpers__/factory.js';

const createEditor = () =>
  new Editor(baseCreateScroll('<p><br></p>', createRegistry([Formula, Video])));

const exportHTML = (editor: Editor) =>
  editor.getHTML(0, editor.scroll.length());

// Regression tests for CVE-2025-15056 / GHSA-v3m3-f69x-jf25:
// embed values must be escaped when exported via getHTML/getSemanticHTML.
describe('Embed HTML export escaping', () => {
  beforeAll(() => {
    // @ts-expect-error
    window.katex = {
      render: (value: string, node: Element) => {
        node.textContent = value;
      },
    };
  });

  afterAll(() => {
    // @ts-expect-error
    delete window.katex;
  });

  test('formula value is escaped', () => {
    const editor = createEditor();
    editor.insertContents(
      0,
      new Delta().insert({ formula: '</span><img src=x onerror=alert(1)>' }),
    );
    const html = exportHTML(editor);
    expect(html).not.toContain('<img');
    expect(html).toContain(
      '<span>&lt;/span&gt;&lt;img src=x onerror=alert(1)&gt;</span>',
    );
  });

  test('formula keeps plain values', () => {
    const editor = createEditor();
    editor.insertContents(0, new Delta().insert({ formula: 'e=mc^2' }));
    expect(exportHTML(editor)).toContain('<span>e=mc^2</span>');
  });

  test('video url cannot break out of href', () => {
    const editor = createEditor();
    editor.insertContents(
      0,
      new Delta().insert({
        video: 'https://example.com" onmouseover="alert(1)',
      }),
    );
    const html = exportHTML(editor);
    expect(html).not.toContain('" onmouseover="');
    expect(html).toContain('&quot; onmouseover=&quot;alert(1)');
  });

  test('video keeps plain urls', () => {
    const editor = createEditor();
    editor.insertContents(
      0,
      new Delta().insert({ video: 'https://www.youtube.com/embed/abc?a=1' }),
    );
    expect(exportHTML(editor)).toContain(
      '<a href="https://www.youtube.com/embed/abc?a=1">https://www.youtube.com/embed/abc?a=1</a>',
    );
  });

  test('video with unsafe protocol is exported as about:blank', () => {
    const editor = createEditor();
    editor.insertContents(
      0,
      new Delta().insert({ video: 'javascript:alert(1)' }),
    );
    expect(exportHTML(editor)).not.toContain('javascript:');
  });
});
