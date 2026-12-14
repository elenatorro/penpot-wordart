import './style.css';
import type { PluginMessage, Settings, Support, UIMessage } from './model';
import { renderPreview } from './preview';
import { SHAPES, modeOf, type ShapeId } from './shapes';
import { GALLERY, STYLES, type StyleId } from './styles';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const unsupportedEl = $<HTMLParagraphElement>('unsupported');
const textEl = $<HTMLInputElement>('text');
const galleryEl = $<HTMLDivElement>('gallery');
const shapeEl = $<HTMLSelectElement>('shape');
const styleEl = $<HTMLSelectElement>('style');
const fontSizeEl = $<HTMLInputElement>('font-size');
const offsetFieldEl = $<HTMLLabelElement>('offset-field');
const offsetEl = $<HTMLInputElement>('start-offset');
const offsetValueEl = $<HTMLSpanElement>('offset-value');
const flipFieldEl = $<HTMLLabelElement>('flip-field');
const flipEl = $<HTMLInputElement>('flip');
const previewEl = $<HTMLDivElement>('preview');
const errorEl = $<HTMLParagraphElement>('error');
const insertEl = $<HTMLButtonElement>('insert');
const applyEl = $<HTMLButtonElement>('apply');
const flatEl = $<HTMLButtonElement>('flat');

let supported = false;
let selectedTexts = 0;
let busy = false;

function send(message: UIMessage) {
  parent.postMessage(message, '*');
}

function settings(): Settings {
  return {
    text: textEl.value,
    shape: shapeEl.value as ShapeId,
    style: styleEl.value as StyleId,
    fontSize: Math.max(1, Number(fontSizeEl.value) || 48),
    startOffset: Number(offsetEl.value),
    flip: flipEl.checked,
  };
}

function setSettings(s: Settings) {
  textEl.value = s.text;
  shapeEl.value = s.shape;
  styleEl.value = s.style;
  fontSizeEl.value = String(s.fontSize);
  offsetEl.value = String(s.startOffset);
  flipEl.checked = s.flip;
  update();
}

function syncButtons() {
  insertEl.disabled = !supported || busy;
  applyEl.disabled = flatEl.disabled = !supported || busy || selectedTexts === 0;
}

function setError(message: string | null) {
  errorEl.hidden = !message;
  errorEl.textContent = message ?? '';
}

function setSupport({ textPath, bends }: Support) {
  supported = textPath;
  const message = !textPath
    ? 'This file does not have the text/path feature, so text cannot be laid on curves.'
    : !bends
      ? 'Text only bends with the new render engine (render-wasm). It stays flat in this file.'
      : null;
  unsupportedEl.hidden = !message;
  unsupportedEl.textContent = message ?? '';
  syncButtons();
}

function fillSelects() {
  for (const { id, label, mode } of SHAPES) {
    shapeEl.add(new Option(`${label} (${mode === 'follow' ? 'follow' : 'envelope'})`, id));
  }
  for (const { id, label } of STYLES) styleEl.add(new Option(label, id));
}

function renderGallery() {
  const current = settings();
  galleryEl.replaceChildren(
    ...GALLERY.map(({ shape, style }) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.title = `${SHAPES.find((s) => s.id === shape)?.label} · ${STYLES.find((s) => s.id === style)?.label}`;
      tile.classList.toggle('active', current.shape === shape && current.style === style);
      tile.innerHTML = renderPreview({ text: current.text, shape, style, startOffset: 0 });
      tile.addEventListener('click', () => {
        shapeEl.value = shape;
        styleEl.value = style;
        update();
      });
      return tile;
    }),
  );
}

function update() {
  const s = settings();
  const follow = modeOf(s.shape) === 'follow';
  offsetFieldEl.hidden = flipFieldEl.hidden = !follow;
  offsetValueEl.textContent = `${Math.round(s.startOffset * 100)}%`;
  previewEl.innerHTML = renderPreview(s);
  renderGallery();
}

function act(message: UIMessage) {
  setError(null);
  busy = true;
  syncButtons();
  send(message);
}

window.addEventListener('message', (event: MessageEvent<PluginMessage>) => {
  if (event.source !== window.parent) return;
  const msg = event.data;
  switch (msg.type) {
    case 'theme':
      document.body.dataset.theme = msg.theme;
      break;
    case 'support':
      setSupport(msg.support);
      break;
    case 'selection':
      selectedTexts = msg.texts;
      if (msg.settings) setSettings(msg.settings);
      syncButtons();
      break;
    case 'done':
      busy = false;
      syncButtons();
      break;
    case 'error':
      setError(msg.message);
      break;
  }
});

textEl.addEventListener('input', update);
shapeEl.addEventListener('change', update);
styleEl.addEventListener('change', update);
offsetEl.addEventListener('input', update);
insertEl.addEventListener('click', () => act({ type: 'insert', settings: settings() }));
applyEl.addEventListener('click', () => act({ type: 'apply', settings: settings() }));
flatEl.addEventListener('click', () => act({ type: 'flat' }));

const params = new URLSearchParams(location.hash.split('?')[1] ?? location.search);
document.body.dataset.theme = params.get('theme') ?? 'dark';
fillSelects();
update();
syncButtons();
send({ type: 'ready' });
