// The LangExtract module's model, for the diagrams that reuse the shared
// LangExtract layouts (langextract-flow.mjs, langextract-architecture.svg.mjs).
// It is a helper, not a diagram, so it has no .svg of its own.
//
// Facts (lessons 12 to 15, model changed 2026-12-10): the service's
// default model, LX_DEFAULT_MODEL, and the workshops' LX_MODEL parameter
// are both gemma4:12b, the course's one chat model (lesson 12, "Which
// Model"). Before it they were qwen2.5:7b, because llama3.2:3b returned no
// extractions in LangExtract's format. langextract-flow.mjs and
// langextract-architecture.svg.mjs both name gemma4:12b themselves. A box
// in an older layout that still names llama3.2:3b or llama3.1:8b is drawn
// with MODEL instead, without a second copy of the layout.
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

export const MODEL = 'gemma4:12b';

const box = Diagram.prototype.box;
Diagram.prototype.box = function (o) {
  if (o.title === 'llama3.1:8b') {
    o = { ...o, title: MODEL, lines: ['the model that', 'model_id names'] };
  }
  if (o.lines) {
    o = { ...o, lines: o.lines.map((l) => l.replace('(llama3.2:3b)', `(${MODEL})`).replace('llama3.1:8b', MODEL)) };
  }
  return box.call(this, o);
};

/**
 * Write the next Diagram the importing script draws to `url` (its own
 * import.meta.url) instead of the URL that diagram passes: lets a lesson's
 * script run a shared diagram under its own name.
 */
export function writeAs(url) {
  const write = Diagram.prototype.write;
  Diagram.prototype.write = function () {
    Diagram.prototype.write = write;
    return write.call(this, url);
  };
}
