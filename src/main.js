import tinymce from 'tinymce/tinymce';
import 'tinymce/models/dom/model';
import 'tinymce/themes/silver';
import 'tinymce/icons/default';
import 'tinymce/skins/ui/oxide/skin.js';
import 'tinymce/skins/ui/oxide/content.js';
import 'tinymce/skins/content/default/content.js';
import 'tinymce/plugins/lists';
import 'tinymce/plugins/link';
import 'tinymce/plugins/code';
import 'tinymce/plugins/wordcount';
import './style.css';
import { OLD, NEW } from './content.js';

const TITLE_MAX = 80, TITLE_WARN = 60, STAND_MAX = 140;
const $ = (id) => document.getElementById(id);
const titleEl = $('title'), standEl = $('standfirst'), metaEl = $('meta');

// Styles inside the editor: mirror the article page.
const CONTENT_CSS = `
  body { font-family: Georgia, 'Times New Roman', serif; font-size: 17px; line-height: 1.6; color: #212529; margin: 20px 24px; }
  p.intro { font-size: 21px; line-height: 1.5; font-weight: 600; }
  h2 { font-size: 22px; line-height: 1.3; margin: 1.4em 0 .4em; }
  blockquote { border-left: 3px solid #adb5bd; margin: 1em 0; padding-left: 1em; font-style: italic; }
  p.citation { font-family: 'Nunito Sans', sans-serif; font-size: 13px; color: #495057; }
  /* Editor-only labels so editorial can see which style a block has */
  p.intro, h2 { position: relative; }
  p.intro::before, h2::before { position: absolute; left: -2px; top: -16px; font: 700 10px/1 'Nunito Sans', sans-serif; letter-spacing: .06em; color: #0a58ca; }
  p.intro::before { content: 'INTRO'; }
  h2::before { content: 'CROSSHEAD'; }
  .wsa-flag { outline: 2px dashed #b02a37; outline-offset: 3px; }
`;

function counter(el, countEl, max, warnAt) {
  const n = el.value.length;
  countEl.textContent = `${n}/${max}`;
  countEl.className = 'count' + (n >= max ? ' over' : warnAt && n > warnAt ? ' warn' : '');
}

function truncate(s, n) { return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; }

function renderPreviews() {
  counter(titleEl, $('title-count'), TITLE_MAX, TITLE_WARN);
  counter(standEl, $('stand-count'), STAND_MAX);
  $('card-title').textContent = titleEl.value;
  $('card-stand').textContent = standEl.value;
  $('serp-title').textContent = truncate(titleEl.value, TITLE_WARN);
  $('serp-desc').textContent = truncate(metaEl.value.trim() || standEl.value, 158);
  $('card-cat').textContent = $('cat').value;
}

// Find problems in the body content and offer one-click fixes.
function check(editor) {
  const body = editor.getBody();
  body.querySelectorAll('.wsa-flag').forEach((n) => n.classList.remove('wsa-flag'));
  const issues = [];
  const blocks = [...body.children];

  blocks.forEach((el) => {
    const text = el.textContent.trim();
    const words = text.split(/\s+/).filter(Boolean).length;
    // A paragraph that is just one bold run = a fake heading.
    if (el.tagName === 'P' && !el.classList.contains('intro') && text && el.children.length === 1 &&
        ['STRONG', 'B'].includes(el.firstElementChild.tagName) && el.firstElementChild.textContent.trim() === text && words <= 12) {
      issues.push({ el, msg: `“${truncate(text, 50)}” is bold text, not a heading.`, fix: 'Make it a Crosshead',
        run: () => editor.dom.rename(el, 'h2').innerHTML = text });
    }
    // Long headings = a paragraph styled as a heading.
    if (/^H[1-6]$/.test(el.tagName) && words > 15) {
      issues.push({ el, msg: `A ${words}-word heading. Headings should be short labels.`, fix: blocks[0] === el ? 'Make it the Intro' : 'Make it a paragraph',
        run: () => { const p = editor.dom.rename(el, 'p'); if (blocks[0] === el) p.className = 'intro'; } });
    }
    // Old heading levels the template should not get.
    if (/^H[3-6]$/.test(el.tagName) && words <= 15) {
      issues.push({ el, msg: `“${truncate(text, 50)}” is an ${el.tagName}. Use Crosshead (H2).`, fix: 'Make it a Crosshead',
        run: () => editor.dom.rename(el, 'h2') });
    }
  });

  const first = blocks.find((b) => b.textContent.trim());

  // Intro is only allowed on the opening paragraph.
  blocks.forEach((el) => {
    if (el !== first && el.tagName === 'P' && el.classList.contains('intro')) {
      issues.push({ el, msg: 'Only the first paragraph can be the Intro.', fix: 'Make it a paragraph',
        run: () => el.classList.remove('intro') });
    }
  });

  if (first && !(first.tagName === 'P' && first.classList.contains('intro')) && !issues.some((i) => i.el === first)) {
    issues.push({ el: first, msg: 'The article should open with an Intro paragraph.', fix: 'Make it the Intro',
      run: () => { const p = editor.dom.rename(first, 'p'); p.className = 'intro'; } });
  }

  const box = $('warnings');
  box.innerHTML = '';
  issues.forEach((i) => {
    i.el.classList.add('wsa-flag');
    const row = document.createElement('div');
    row.className = 'warning';
    const msg = document.createElement('span');
    msg.textContent = i.msg;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = i.fix;
    btn.addEventListener('click', () => {
      editor.undoManager.transact(() => i.run());
      editor.nodeChanged();
      afterChange(editor);
    });
    row.append(msg, btn);
    box.append(row);
  });
}

function showHtml(editor) {
  const html = editor.getContent()
    .replace(/ class="wsa-flag"/g, '')
    .replace(/ wsa-flag/g, '');
  $('html-out').textContent = html.replace(/></g, '>\n<');
}

function afterChange(editor) { check(editor); showHtml(editor); }

tinymce.init({
  selector: '#content',
  license_key: 'gpl',
  skin: 'oxide',
  content_css: 'default',
  content_style: CONTENT_CSS,
  height: 560,
  menubar: 'edit insert',
  promotion: false,
  branding: false,
  plugins: 'lists link code wordcount',
  toolbar: 'undo redo | styles | bold italic | bullist numlist | link | code',
  statusbar: true,
  elementpath: false,
  style_formats: [
    { title: 'Intro', block: 'p', classes: 'intro', attributes: { class: 'intro' } },
    { title: 'Crosshead', block: 'h2' },
    { title: 'Paragraph', block: 'p', attributes: { class: '' } },
    { title: 'Quotation', block: 'blockquote', wrapper: false },
    { title: 'Citation', block: 'p', classes: 'citation', attributes: { class: 'citation' } },
  ],
  style_formats_autohide: false,
  // Headings editorial can't pick directly: anything pasted in gets flagged.
  valid_classes: { p: 'intro citation wsa-flag', '*': 'wsa-flag' },
  setup(editor) {
    editor.on('init', () => { editor.setContent(NEW); afterChange(editor); });
    editor.on('input change undo redo SetContent ExecCommand', () => afterChange(editor));
  },
}).then(([editor]) => {
  $('load-old').addEventListener('click', () => { editor.setContent(OLD); afterChange(editor); toast('Loaded the current markup. See the warnings above the editor.'); });
  $('load-new').addEventListener('click', () => { editor.setContent(NEW); afterChange(editor); toast('Loaded the fixed markup.'); });
});

[titleEl, standEl, metaEl, $('cat')].forEach((el) => el.addEventListener('input', renderPreviews));
// Standfirst is one sentence: block line breaks.
standEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
$('save').addEventListener('click', () => toast('Prototype only: nothing is saved.'));

let t;
function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(t); t = setTimeout(() => el.classList.remove('show'), 2600); }

renderPreviews();
