// Must be imported BEFORE react-dom / @testing-library so they see a DOM.
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
const g = globalThis as Record<string, unknown>;
g.window = dom.window;
g.document = dom.window.document;
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true });
for (const key of Object.getOwnPropertyNames(dom.window)) {
  if (key in globalThis) continue;
  try {
    Object.defineProperty(globalThis, key, { get: () => (dom.window as unknown as Record<string, unknown>)[key], configurable: true });
  } catch {
    // ignore properties that cannot be redefined
  }
}
g.IS_REACT_ACT_ENVIRONMENT = true;
