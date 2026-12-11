const isMac = /Mac/i.test(navigator.platform);
const isWindows = /Win/i.test(navigator.platform);

// Human readable names for toolbar controls, used for aria-label and title.
// Keyed by format, then by control value ('' for a button or select without one).
// Replace or extend entries to localize the toolbar.
const LABELS: Record<string, string | Record<string, string>> = {
  align: {
    '': 'Align left',
    center: 'Align center',
    right: 'Align right',
    justify: 'Justify',
  },
  background: 'Highlight color',
  blockquote: 'Quote',
  bold: 'Bold',
  clean: 'Clear formatting',
  code: 'Inline code',
  'code-block': 'Code block',
  color: 'Text color',
  direction: {
    '': 'Left-to-right text',
    rtl: 'Right-to-left text',
  },
  font: 'Font',
  formula: 'Formula',
  header: {
    '1': 'Heading 1',
    '2': 'Heading 2',
    '3': 'Heading 3',
    '4': 'Heading 4',
    '5': 'Heading 5',
    '6': 'Heading 6',
  },
  image: 'Image',
  indent: {
    '+1': 'Increase indent',
    '-1': 'Decrease indent',
  },
  italic: 'Italic',
  link: 'Link',
  list: {
    bullet: 'Bulleted list',
    check: 'Checklist',
    ordered: 'Numbered list',
  },
  redo: 'Redo',
  script: {
    sub: 'Subscript',
    super: 'Superscript',
  },
  size: 'Text size',
  strike: 'Strikethrough',
  table: 'Table',
  underline: 'Underline',
  undo: 'Undo',
  video: 'Video',
};

// Names for dropdowns (select controls), when they differ from the button names
const SELECT_LABELS: Record<string, string> = {
  align: 'Alignment',
  header: 'Heading',
};

// Shortcuts bound by the core keyboard and history modules.
// Theme specific shortcuts (like snow's link shortcut) are added by the theme.
const SHORTCUTS: Record<string, string> = {
  bold: 'B',
  italic: 'I',
  underline: 'U',
  undo: 'Z',
  redo: isWindows ? 'Y' : 'Shift+Z',
};

function getLabel(format: string, value?: string | null, isSelect = false) {
  if (isSelect && SELECT_LABELS[format] != null) return SELECT_LABELS[format];
  const entry = LABELS[format];
  if (typeof entry === 'string') return entry;
  if (entry != null && !isSelect && entry[value ?? ''] != null) {
    return entry[value ?? ''];
  }
  return value ? `${format}: ${value}` : format;
}

function formatShortcut(key: string) {
  if (isMac) {
    return `⌘${key.replace('Shift+', '⇧')}`;
  }
  return `Ctrl+${key}`;
}

function getTitle(
  format: string,
  value?: string | null,
  isSelect = false,
  shortcut?: string,
) {
  const label = getLabel(format, value, isSelect);
  const key = shortcut ?? (value || isSelect ? undefined : SHORTCUTS[format]);
  return key ? `${label} (${formatShortcut(key)})` : label;
}

export { LABELS, SELECT_LABELS, SHORTCUTS, getLabel, getTitle, formatShortcut };
