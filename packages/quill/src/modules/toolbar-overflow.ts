import type Quill from '../core/quill.js';

// Moves toolbar groups that don't fit on one line into a "more" menu.
// Enabled with the toolbar's `overflow: true` option.
class ToolbarOverflow {
  quill: Quill;
  container: HTMLElement;
  group: HTMLSpanElement;
  button: HTMLButtonElement;
  menu: HTMLDivElement;
  observer: ResizeObserver | null = null;
  onChange: (() => void) | null = null;

  constructor(quill: Quill, container: HTMLElement) {
    this.quill = quill;
    this.container = container;
    this.container.classList.add('ql-toolbar-overflow');

    this.group = document.createElement('span');
    this.group.classList.add('ql-formats', 'ql-overflow');
    this.button = document.createElement('button');
    this.button.setAttribute('type', 'button');
    this.button.classList.add('ql-more');
    this.button.setAttribute('aria-label', 'More');
    this.button.setAttribute('title', 'More');
    this.button.setAttribute('aria-haspopup', 'true');
    this.button.setAttribute('aria-expanded', 'false');
    this.button.textContent = '⋯'; // themes replace this with an icon
    this.menu = document.createElement('div');
    this.menu.classList.add('ql-overflow-menu');
    this.menu.id = `ql-overflow-menu-${ToolbarOverflow.counter}`;
    ToolbarOverflow.counter += 1;
    this.button.setAttribute('aria-controls', this.menu.id);
    this.group.appendChild(this.button);
    this.group.appendChild(this.menu);
    this.container.appendChild(this.group);

    this.button.addEventListener('click', (event) => {
      event.preventDefault();
      this.toggle();
    });
    this.group.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && this.isOpen()) {
        event.preventDefault();
        this.close();
        this.button.focus();
      }
    });
    this.quill.emitter.listenDOM('click', document.body, (event: Event) => {
      if (!this.isOpen()) return;
      if (this.group.contains(event.target as Node)) return;
      this.close();
    });

    if (typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(() => this.layout());
      this.observer.observe(this.container);
    }
    this.layout();
  }

  static counter = 0;

  groups(): HTMLElement[] {
    const visible = Array.from(this.container.children).filter(
      (node) => node !== this.group && node.classList.contains('ql-formats'),
    ) as HTMLElement[];
    const hidden = Array.from(this.menu.children) as HTMLElement[];
    return visible.concat(hidden);
  }

  isOpen() {
    return this.group.classList.contains('ql-expanded');
  }

  open() {
    this.group.classList.add('ql-expanded');
    this.button.setAttribute('aria-expanded', 'true');
    this.onChange?.();
  }

  close() {
    this.group.classList.remove('ql-expanded');
    this.button.setAttribute('aria-expanded', 'false');
    this.onChange?.();
  }

  toggle() {
    if (this.isOpen()) {
      this.close();
    } else {
      this.open();
    }
  }

  // Put every group back on the toolbar, then move groups from the end into
  // the menu until the toolbar (including the "more" button) fits on one line.
  layout() {
    const groups = this.groups();
    groups.forEach((group) => {
      this.container.insertBefore(group, this.group);
    });
    this.group.style.display = 'none';
    if (groups.length < 2 || !this.wraps(groups)) {
      this.close();
      return;
    }
    this.group.style.display = '';
    const visible = groups.slice();
    while (visible.length > 1 && this.wraps(visible.concat(this.group))) {
      const last = visible.pop() as HTMLElement;
      this.menu.insertBefore(last, this.menu.firstChild);
    }
    this.onChange?.();
  }

  wraps(elements: HTMLElement[]) {
    const top = elements[0].offsetTop;
    return elements.some((element) => element.offsetTop > top);
  }
}

export default ToolbarOverflow;
