import Delta from 'quill-delta';
import { EmbedBlot, Scope } from 'parchment';
import Quill from '../core/quill.js';
import logger from '../core/logger.js';
import Module from '../core/module.js';
import type { Range } from '../core/selection.js';
import ToolbarOverflow from './toolbar-overflow.js';
import InlinePrompt from '../ui/inline-prompt.js';
import type { InlinePromptOptions } from '../ui/inline-prompt.js';
import { getLabel, getTitle } from '../ui/toolbar-labels.js';

const debug = logger('quill:toolbar');

type Handler = (this: Toolbar, value: any) => void;

export type ToolbarConfig = Array<
  string[] | Array<string | Record<string, unknown>>
>;
export interface ToolbarProps {
  container?: HTMLElement | ToolbarConfig | null;
  handlers?: Record<string, Handler>;
  option?: number;
  module?: boolean;
  theme?: boolean;
  // Move groups that don't fit on one line into a "more" menu
  overflow?: boolean;
}

class Toolbar extends Module<ToolbarProps> {
  static DEFAULTS: ToolbarProps;

  container?: HTMLElement | null;
  controls: [string, HTMLElement][];
  handlers: Record<string, Handler>;
  overflow: ToolbarOverflow | null = null;
  inlinePrompt: InlinePrompt | null = null;
  tabStop: HTMLElement | null = null;

  constructor(quill: Quill, options: Partial<ToolbarProps>) {
    super(quill, options);
    if (Array.isArray(this.options.container)) {
      const container = document.createElement('div');
      container.setAttribute('role', 'toolbar');
      addControls(container, this.options.container);
      quill.container?.parentNode?.insertBefore(container, quill.container);
      this.container = container;
    } else if (typeof this.options.container === 'string') {
      this.container = document.querySelector(this.options.container);
    } else {
      this.container = this.options.container;
    }
    if (!(this.container instanceof HTMLElement)) {
      debug.error('Container required for toolbar', this.options);
      return;
    }
    this.container.classList.add('ql-toolbar');
    if (!this.container.hasAttribute('role')) {
      this.container.setAttribute('role', 'toolbar');
    }
    this.controls = [];
    this.handlers = {};
    if (this.options.handlers) {
      Object.keys(this.options.handlers).forEach((format) => {
        const handler = this.options.handlers?.[format];
        if (handler) {
          this.addHandler(format, handler);
        }
      });
    }
    Array.from(this.container.querySelectorAll('button, select')).forEach(
      (input) => {
        // @ts-expect-error
        this.attach(input);
      },
    );
    if (this.options.overflow) {
      this.overflow = new ToolbarOverflow(this.quill, this.container);
      // Opening, closing or re-laying out the menu changes what's reachable
      this.overflow.onChange = () => this.updateTabStops();
    }
    this.updateHistoryControls();
    this.updateTabStops();
    this.quill.on(Quill.events.HISTORY_CHANGE, () => {
      this.updateHistoryControls();
      // A disabled control can't hold the tab stop
      this.updateTabStops();
    });
    this.container.addEventListener('focusin', (event) => {
      const target = event.target as HTMLElement;
      if (this.getFocusableControls().includes(target)) {
        this.tabStop = target;
        this.updateTabStops();
      }
    });
    this.container.addEventListener('keydown', (event) => {
      this.handleKeydown(event);
    });
    this.quill.on(Quill.events.EDITOR_CHANGE, () => {
      const [range] = this.quill.selection.getRange(); // quill.getSelection triggers update
      this.update(range);
    });
  }

  // Ask for a value with a small input next to the selection
  prompt(range: Range, options: InlinePromptOptions) {
    if (this.inlinePrompt == null) {
      this.inlinePrompt = new InlinePrompt(this.quill);
    }
    this.inlinePrompt.open(range, options);
  }

  // Every control that can take part in keyboard navigation
  getToolbarControls(): HTMLElement[] {
    if (this.container == null) return [];
    return Array.from(
      this.container.querySelectorAll<HTMLElement>(
        'button, select, input:not([type="hidden"]):not([type="file"]), .ql-picker-label',
      ),
    ).filter((control) => control.closest('.ql-picker-options') == null);
  }

  // Controls reachable with the keyboard right now, in visual order
  getFocusableControls(): HTMLElement[] {
    return this.getToolbarControls().filter(
      (control) =>
        control.closest('.ql-overflow:not(.ql-expanded) .ql-overflow-menu') ==
          null &&
        !control.hasAttribute('disabled') &&
        !control.hidden &&
        control.style.display !== 'none',
    );
  }

  // Roving tabindex: the toolbar is a single tab stop, arrow keys move within it
  updateTabStops() {
    const controls = this.getFocusableControls();
    if (controls.length === 0) return;
    if (this.tabStop == null || !controls.includes(this.tabStop)) {
      [this.tabStop] = controls;
    }
    // Unreachable controls (disabled, or in a closed menu) get -1 too, so they
    // don't come back as extra tab stops once reachable again
    this.getToolbarControls().forEach((control) => {
      control.tabIndex = control === this.tabStop ? 0 : -1;
    });
  }

  handleKeydown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    const target = event.target as HTMLElement;
    // Leave open dropdowns and text inputs to handle their own keys
    if (target.closest('.ql-picker-options') != null) return;
    if (target.getAttribute('aria-expanded') === 'true') return;
    if (target.tagName === 'INPUT' || target.tagName === 'SELECT') return;
    const controls = this.getFocusableControls();
    const index = controls.indexOf(target);
    if (index < 0) return;
    let next: number;
    switch (event.key) {
      case 'ArrowRight':
        next = (index + 1) % controls.length;
        break;
      case 'ArrowLeft':
        next = (index - 1 + controls.length) % controls.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = controls.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.tabStop = controls[next];
    this.updateTabStops();
    controls[next].focus();
  }

  addHandler(format: string, handler: Handler) {
    this.handlers[format] = handler;
  }

  attach(input: HTMLElement) {
    let format = Array.from(input.classList).find((className) => {
      return className.indexOf('ql-') === 0;
    });
    if (!format) return;
    format = format.slice('ql-'.length);
    if (input.tagName === 'BUTTON') {
      input.setAttribute('type', 'button');
    }
    const isSelect = input.tagName === 'SELECT';
    const value = isSelect ? null : input.getAttribute('value');
    if (!input.hasAttribute('aria-label')) {
      input.setAttribute('aria-label', getLabel(format, value, isSelect));
    }
    if (!input.hasAttribute('title')) {
      input.setAttribute('title', getTitle(format, value, isSelect));
    }
    if (
      this.handlers[format] == null &&
      this.quill.scroll.query(format) == null
    ) {
      debug.warn('ignoring attaching to nonexistent format', format, input);
      return;
    }
    const eventName = input.tagName === 'SELECT' ? 'change' : 'click';
    input.addEventListener(eventName, (e) => {
      let value;
      if (input.tagName === 'SELECT') {
        // @ts-expect-error
        if (input.selectedIndex < 0) return;
        // @ts-expect-error
        const selected = input.options[input.selectedIndex];
        if (selected.hasAttribute('selected')) {
          value = false;
        } else {
          value = selected.value || false;
        }
      } else {
        if (input.classList.contains('ql-active')) {
          value = false;
        } else {
          // @ts-expect-error
          value = input.value || !input.hasAttribute('value');
        }
        e.preventDefault();
      }
      this.quill.focus();
      const [range] = this.quill.selection.getRange();
      if (this.handlers[format] != null) {
        this.handlers[format].call(this, value);
      } else if (
        // @ts-expect-error
        this.quill.scroll.query(format).prototype instanceof EmbedBlot
      ) {
        if (range == null) return;
        this.prompt(range, {
          label: `Enter ${format}`,
          onSubmit: (embedValue, embedRange) => {
            this.quill.updateContents(
              new Delta()
                .retain(embedRange.index)
                .delete(embedRange.length)
                .insert({ [format as string]: embedValue }),
              Quill.sources.USER,
            );
          },
        });
      } else {
        this.quill.format(format, value, Quill.sources.USER);
      }
      this.update(range);
    });
    this.controls.push([format, input]);
  }

  update(range: Range | null) {
    const formats = range == null ? {} : this.quill.getFormat(range);
    this.controls.forEach((pair) => {
      const [format, input] = pair;
      if (format === 'undo' || format === 'redo') {
        this.updateHistoryControl(format, input);
        return;
      }
      if (input.tagName === 'SELECT') {
        let option: HTMLOptionElement | null = null;
        if (range == null) {
          option = null;
        } else if (formats[format] == null) {
          option = input.querySelector('option[selected]');
        } else if (!Array.isArray(formats[format])) {
          let value = formats[format];
          if (typeof value === 'string') {
            value = value.replace(/"/g, '\\"');
          }
          option = input.querySelector(`option[value="${value}"]`);
        }
        if (option == null) {
          // @ts-expect-error TODO fix me later
          input.value = ''; // TODO make configurable?
          // @ts-expect-error TODO fix me later
          input.selectedIndex = -1;
        } else {
          option.selected = true;
        }
      } else if (range == null) {
        input.classList.remove('ql-active');
        input.setAttribute('aria-pressed', 'false');
      } else if (input.hasAttribute('value')) {
        // both being null should match (default values)
        // '1' should match with 1 (headers)
        const value = formats[format] as boolean | number | string | object;
        const isActive =
          value === input.getAttribute('value') ||
          (value != null && value.toString() === input.getAttribute('value')) ||
          (value == null && !input.getAttribute('value'));
        input.classList.toggle('ql-active', isActive);
        input.setAttribute('aria-pressed', isActive.toString());
      } else {
        const isActive = formats[format] != null;
        input.classList.toggle('ql-active', isActive);
        input.setAttribute('aria-pressed', isActive.toString());
      }
    });
  }

  updateHistoryControls() {
    this.controls.forEach(([format, input]) => {
      if (format === 'undo' || format === 'redo') {
        this.updateHistoryControl(format, input);
      }
    });
  }

  updateHistoryControl(format: 'undo' | 'redo', input: HTMLElement) {
    // Leave custom handlers alone; they may not be backed by the history module
    if (this.handlers[format] !== Toolbar.DEFAULTS.handlers?.[format]) return;
    const stack = this.quill.history?.stack[format];
    const disabled = stack == null || stack.length === 0;
    input.toggleAttribute('disabled', disabled);
    input.setAttribute('aria-disabled', disabled.toString());
    // Undo and redo are actions, not toggles
    input.removeAttribute('aria-pressed');
  }
}
Toolbar.DEFAULTS = {};

function addButton(container: HTMLElement, format: string, value?: string) {
  const input = document.createElement('button');
  input.setAttribute('type', 'button');
  input.classList.add(`ql-${format}`);
  input.setAttribute('aria-pressed', 'false');
  if (value != null) {
    input.value = value;
  }
  input.setAttribute('aria-label', getLabel(format, value));
  container.appendChild(input);
}

function addControls(
  container: HTMLElement,
  groups:
    | (string | Record<string, unknown>)[][]
    | (string | Record<string, unknown>)[],
) {
  if (!Array.isArray(groups[0])) {
    // @ts-expect-error
    groups = [groups];
  }
  groups.forEach((controls: any) => {
    const group = document.createElement('span');
    group.classList.add('ql-formats');
    controls.forEach((control: any) => {
      if (typeof control === 'string') {
        addButton(group, control);
      } else {
        const format = Object.keys(control)[0];
        const value = control[format];
        if (Array.isArray(value)) {
          addSelect(group, format, value);
        } else {
          addButton(group, format, value);
        }
      }
    });
    container.appendChild(group);
  });
}

function addSelect(
  container: HTMLElement,
  format: string,
  values: Array<string | boolean>,
) {
  const input = document.createElement('select');
  input.classList.add(`ql-${format}`);
  values.forEach((value) => {
    const option = document.createElement('option');
    if (value !== false) {
      option.setAttribute('value', String(value));
    } else {
      option.setAttribute('selected', 'selected');
    }
    input.appendChild(option);
  });
  container.appendChild(input);
}

Toolbar.DEFAULTS = {
  container: null,
  handlers: {
    clean() {
      const range = this.quill.getSelection();
      if (range == null) return;
      if (range.length === 0) {
        const formats = this.quill.getFormat();
        Object.keys(formats).forEach((name) => {
          // Clean functionality in existing apps only clean inline formats
          if (this.quill.scroll.query(name, Scope.INLINE) != null) {
            this.quill.format(name, false, Quill.sources.USER);
          }
        });
      } else {
        this.quill.removeFormat(range.index, range.length, Quill.sources.USER);
      }
    },
    direction(value) {
      const { align } = this.quill.getFormat();
      if (value === 'rtl' && align == null) {
        this.quill.format('align', 'right', Quill.sources.USER);
      } else if (!value && align === 'right') {
        this.quill.format('align', false, Quill.sources.USER);
      }
      this.quill.format('direction', value, Quill.sources.USER);
    },
    indent(value) {
      const range = this.quill.getSelection();
      // @ts-expect-error
      const formats = this.quill.getFormat(range);
      // @ts-expect-error
      const indent = parseInt(formats.indent || 0, 10);
      if (value === '+1' || value === '-1') {
        let modifier = value === '+1' ? 1 : -1;
        if (formats.direction === 'rtl') modifier *= -1;
        this.quill.format('indent', indent + modifier, Quill.sources.USER);
      }
    },
    link(value) {
      if (value === true) {
        const range = this.quill.getSelection(true);
        this.prompt(range, {
          label: 'Enter link URL',
          placeholder: 'https://',
          onSubmit: (url) => {
            this.quill.format('link', url, Quill.sources.USER);
          },
        });
        return;
      }
      this.quill.format('link', value, Quill.sources.USER);
    },
    list(value) {
      const range = this.quill.getSelection();
      // @ts-expect-error
      const formats = this.quill.getFormat(range);
      if (value === 'check') {
        if (formats.list === 'checked' || formats.list === 'unchecked') {
          this.quill.format('list', false, Quill.sources.USER);
        } else {
          this.quill.format('list', 'unchecked', Quill.sources.USER);
        }
      } else {
        this.quill.format('list', value, Quill.sources.USER);
      }
    },
    redo() {
      this.quill.history.redo();
    },
    undo() {
      this.quill.history.undo();
    },
  },
};

export { Toolbar as default, addControls };
