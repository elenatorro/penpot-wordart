import './style.css';
import type { PluginMessage, Settings, Support, UIMessage } from './model';
import { renderPreview } from './preview';
import { SHAPES, modeOf, type ShapeId } from './shapes';
import { GALLERY, STYLES, type StyleId } from './styles';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const unsupportedEl = $<HTMLParagraphElement>('unsupported');
const textEl = $<HTMLInputElement>('text');
const galleryEl = $<HTMLDivElement>('gallery');
const shapesFollowEl = $<HTMLDivElement>('shapes-follow');
const shapesEnvelopeEl = $<HTMLDivElement>('shapes-envelope');
const tabs = {
  gallery: { tab: $<HTMLButtonElement>('tab-gallery'), panel: $<HTMLElement>('panel-gallery') },
  shapes: { tab: $<HTMLButtonElement>('tab-shapes'), panel: $<HTMLElement>('panel-shapes') },
};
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
let shape: ShapeId = SHAPES[0].id;
let selectedTexts = 0;
let busy = false;

function send(message: UIMessage) {
  parent.postMessage(message, '*');
}

function settings(): Settings {
  return {
    text: textEl.value,
    shape,
    style: styleEl.value as StyleId,
    fontSize: Math.max(1, Number(fontSizeEl.value) || 48),
    startOffset: Number(offsetEl.value),
    flip: flipEl.checked,
  };
}

function setSettings(s: Settings) {
  textEl.value = s.text;
  shape = s.shape;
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
  for (const { id, label } of STYLES) styleEl.add(new Option(label, id));
}

function tile(title: string, active: boolean, svg: string, onClick: () => void) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'tile';
  el.title = title;
  el.classList.toggle('active', active);
  el.innerHTML = svg;
  el.addEventListener('click', onClick);
  return el;
}

function renderGallery(current: Settings) {
  galleryEl.replaceChildren(
    ...GALLERY.map(({ shape: id, style }) =>
      tile(
        `${SHAPES.find((s) => s.id === id)?.label} · ${STYLES.find((s) => s.id === style)?.label}`,
        current.shape === id && current.style === style,
        renderPreview({ text: current.text, shape: id, style, startOffset: 0, flip: false, fontSize: current.fontSize }),
        () => {
          shape = id;
          styleEl.value = style;
          update();
        },
      ),
    ),
  );
}

function renderShapes(current: Settings) {
  const tiles = (mode: 'follow' | 'envelope') =>
    SHAPES.filter((s) => s.mode === mode).map(({ id, label }) =>
      tile(
        label,
        current.shape === id,
        renderPreview({ ...current, shape: id }, true),
        () => {
          shape = id;
          update();
        },
      ),
    );
  shapesFollowEl.replaceChildren(...tiles('follow'));
  shapesEnvelopeEl.replaceChildren(...tiles('envelope'));
}

function selectTab(name: keyof typeof tabs) {
  for (const [key, { tab, panel }] of Object.entries(tabs)) {
    const active = key === name;
    tab.setAttribute('aria-selected', String(active));
    panel.hidden = !active;
  }
}

function update() {
  const s = settings();
  const follow = modeOf(s.shape) === 'follow';
  offsetFieldEl.hidden = flipFieldEl.hidden = !follow;
  offsetValueEl.textContent = `${Math.round(s.startOffset * 100)}%`;
  offsetEl.style.setProperty('--fill', `${s.startOffset * 100}%`);
  previewEl.innerHTML = renderPreview(s, true);
  renderGallery(s);
  renderShapes(s);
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
fontSizeEl.addEventListener('input', update);
flipEl.addEventListener('change', update);
tabs.gallery.tab.addEventListener('click', () => selectTab('gallery'));
tabs.shapes.tab.addEventListener('click', () => selectTab('shapes'));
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
