import type Quill from '../core/quill.js';
import type { Range } from '../core/selection.js';

interface InlinePromptOptions {
  label: string;
  placeholder?: string;
  value?: string;
  onSubmit: (value: string, range: Range) => void;
}

// A small text input shown inside the editor, next to the selection.
// Replaces window.prompt() for toolbars without a theme tooltip.
class InlinePrompt {
  quill: Quill;
  root: HTMLDivElement;
  input: HTMLInputElement;
  range: Range | null = null;
  onSubmit: InlinePromptOptions['onSubmit'] | null = null;

  constructor(quill: Quill) {
    this.quill = quill;
    this.root = document.createElement('div');
    this.root.classList.add('ql-inline-prompt', 'ql-hidden');
    this.root.setAttribute('role', 'dialog');
    this.input = document.createElement('input');
    this.input.type = 'text';
    this.root.appendChild(this.input);
    this.input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        this.submit();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        this.cancel();
      }
    });
    this.input.addEventListener('blur', () => {
      if (!this.isOpen()) return;
      this.close();
    });
    this.quill.container.appendChild(this.root);
  }

  isOpen() {
    return !this.root.classList.contains('ql-hidden');
  }

  open(range: Range, options: InlinePromptOptions) {
    this.range = range;
    this.onSubmit = options.onSubmit;
    this.input.value = options.value ?? '';
    this.input.placeholder = options.placeholder ?? '';
    this.input.setAttribute('aria-label', options.label);
    this.root.setAttribute('aria-label', options.label);
    this.root.classList.remove('ql-hidden');
    this.position(range);
    this.input.focus();
    this.input.select();
  }

  position(range: Range) {
    const bounds = this.quill.getBounds(range);
    if (bounds == null) return;
    const containerWidth = this.quill.container.clientWidth;
    const left = Math.max(
      0,
      Math.min(bounds.left, containerWidth - this.root.offsetWidth),
    );
    this.root.style.left = `${left}px`;
    this.root.style.top = `${bounds.bottom + 4}px`;
  }

  close() {
    this.root.classList.add('ql-hidden');
    this.onSubmit = null;
  }

  cancel() {
    const { range } = this;
    this.close();
    if (range != null) {
      this.quill.setSelection(range);
    }
  }

  submit() {
    const value = this.input.value.trim();
    const { range, onSubmit } = this;
    this.close();
    if (range == null) return;
    this.quill.setSelection(range);
    if (value && onSubmit) {
      onSubmit(value, range);
    }
  }
}

export type { InlinePromptOptions };
export default InlinePrompt;
