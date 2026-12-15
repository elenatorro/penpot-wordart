import type { Shape, Text } from '@penpot/plugin-types';
import { DATA_KEY, type PluginMessage, type Settings, type StoredSettings, type UIMessage } from './model';
import { buildCurve, fillSpiral, modeOf, textBlock } from './shapes';
import { styleOf } from './styles';

penpot.flags.naturalChildOrdering = true;
penpot.flags.throwValidationErrors = true;

penpot.ui.open('WordArt', '', { width: 360, height: 760 });

function send(message: PluginMessage) {
  penpot.ui.sendMessage(message);
}

function readData(shape: Shape): StoredSettings | null {
  const raw = shape.getPluginData(DATA_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredSettings;
  } catch {
    return null;
  }
}

function selectedTexts(): Text[] {
  return penpot.selection.filter((s): s is Text => s.type === 'text');
}

function sendSupport() {
  const features = penpot.currentFile?.features ?? [];
  send({
    type: 'support',
    support: { textPath: features.includes('text/path'), bends: features.includes('render-wasm/v1') },
  });
}

function sendSelection() {
  const texts = selectedTexts();
  const data = texts.length === 1 ? readData(texts[0]) : null;
  send({ type: 'selection', texts: texts.length, settings: data });
}

function applyStyle(text: Text, settings: Settings) {
  const style = styleOf(settings.style);
  const font = penpot.fonts.findByName(style.fontFamily);
  const variant = font?.variants.find((v) => v.fontWeight === style.fontWeight && v.fontStyle !== 'italic');
  if (font) {
    font.applyToText(text, variant);
  } else {
    text.fontFamily = style.fontFamily;
    text.fontWeight = style.fontWeight;
  }
  text.fontSize = String(settings.fontSize);
  text.fills = style.fills;
  text.strokes = style.strokes;
  text.shadows = style.shadows;
}

function layOnCurve(text: Text, settings: Settings, base: StoredSettings['base']) {
  const curve = buildCurve(settings.shape, { x: text.x, y: text.y, ...base });
  text.textPath =
    curve.mode === 'follow'
      ? { d: curve.d, mode: 'follow', startOffset: settings.startOffset, flip: settings.flip }
      : { d: curve.d, mode: 'envelope' };
  text.setPluginData(DATA_KEY, JSON.stringify({ ...settings, base } satisfies StoredSettings));
}

function insert(settings: Settings) {
  const word = settings.text.trim() || 'Penpot';
  const content = settings.shape === 'spiral' ? fillSpiral(word, settings.fontSize) : word;
  const text = penpot.createText(content);
  if (!text) throw new Error('Penpot could not create the text');

  const [first] = penpot.selection;
  const parent = penpot.selection.length === 1 && first?.type === 'board' ? first : penpot.root;
  if (parent && 'appendChild' in parent) parent.appendChild(text);

  text.name = word;
  applyStyle(text, settings);

  const base = textBlock(content, settings.fontSize, modeOf(settings.shape));
  const { width, height } = buildCurve(settings.shape, { x: 0, y: 0, ...base });
  const center = penpot.viewport.center;
  text.x = Math.round(center.x - width / 2);
  text.y = Math.round(center.y - height / 2);
  layOnCurve(text, { ...settings, text: word }, base);
  penpot.selection = [text];
}

function apply(settings: Settings) {
  const texts = selectedTexts();
  if (!texts.length) throw new Error('Select one or more texts first');
  for (const text of texts) {
    const stored = readData(text);
    const flat = stored?.base ?? { width: text.width, height: text.height };
    const oldSize = stored?.fontSize ?? parseFloat(String(text.fontSize));
    const scale = Number.isFinite(oldSize) && oldSize > 0 ? settings.fontSize / oldSize : 1;
    const base = { width: flat.width * scale, height: flat.height * scale };
    applyStyle(text, settings);
    layOnCurve(text, { ...settings, text: stored?.text ?? text.characters }, base);
  }
}

function flat() {
  for (const text of selectedTexts()) {
    text.textPath = null;
    text.growType = 'auto-width';
  }
}

function run(action: () => void) {
  try {
    action();
  } catch (e) {
    send({ type: 'error', message: e instanceof Error ? e.message : String(e) });
  }
  send({ type: 'done' });
  sendSelection();
}

penpot.ui.onMessage<UIMessage>((msg) => {
  switch (msg.type) {
    case 'ready':
      send({ type: 'theme', theme: penpot.theme });
      sendSupport();
      sendSelection();
      break;
    case 'insert':
      run(() => insert(msg.settings));
      break;
    case 'apply':
      run(() => apply(msg.settings));
      break;
    case 'flat':
      run(flat);
      break;
  }
});

penpot.on('selectionchange', sendSelection);
penpot.on('filechange', sendSupport);
penpot.on('themechange', (theme) => send({ type: 'theme', theme }));
