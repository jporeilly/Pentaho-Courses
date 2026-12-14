// Text Summarization, part 1: the transformation lesson 10 builds first,
// text_summarization.ktr, and what each step reads, calls and writes.
//
// Facts it encodes (lesson 10 and files/solution/text_summarization.ktr):
//   - Steps and hops, in order: csvi-documents (CSV file input,
//     text_summarization_documents.csv, ten documents: document_id,
//     document_type, title, full_text), const-instruction (Add constants,
//     run_instruction), ai-summary (AI Chat, Stream: message full_text, run
//     instruction run_instruction; Ollama, ${MODEL_NAME} gemma4:12b; result
//     llm_json; ${STEP_COPIES} = 2 copies), json-summary (JSON input:
//     summary, bullet_points, key_takeaways, action_items), sv-results
//     (Select values), txt-results (Text file output, summaries.csv).
//   - The error hop: json-summary -> txt-bad-answers (Error handling of
//     step), which writes bad_answers.csv with document_id, llm_json and
//     err_desc for an answer JSON input cannot parse.
//
// Run from this folder:   node 10-summarization-flow.svg.mjs
import { ktrFlow } from './ktr-flow.mjs';

const { d } = ktrFlow({
  file: 'text_summarization.ktr',
  steps: [
    { role: 'source', iconName: 'file-input', title: 'csvi-documents', lines: ['CSV file input: one row', 'per document'] },
    { role: 'engine', iconName: 'scroll-text', title: 'const-instruction', lines: ['Add constants: the same', 'run_instruction on every row'] },
    { role: 'engine', iconName: 'messages-square', title: 'ai-summary', lines: ['AI Chat x${STEP_COPIES} (2): message', 'full_text, result llm_json'] },
    { role: 'engine', iconName: 'file-json', title: 'json-summary', lines: ['JSON input: the answer\'s', 'four parts become fields'] },
    { role: 'engine', iconName: 'list-filter', title: 'sv-results', lines: ['Select values: the document,', 'then its summary fields'] },
    { role: 'write', iconName: 'file-output', title: 'txt-results', lines: ['Text file output'] },
  ],
  side: [
    { at: 0, link: 'in', role: 'source', iconName: 'file-text', title: 'text_summarization_documents.csv', lines: ['ten documents: document_id,', 'document_type, title, full_text'] },
    { at: 1, link: 'sets', role: 'result', iconName: 'scroll-text', title: 'run_instruction', lines: ['"You summarize one business document."', 'One JSON object, in a fixed shape'] },
    { at: 2, link: 'call', role: 'model', iconName: 'brain', title: 'Ollama: ${MODEL_NAME}, gemma4:12b', lines: ['POST ${OLLAMA_URL}/api/chat, one request', 'per row, two at a time'] },
    { at: 3, link: 'out', role: 'reject', iconName: 'file-output', title: 'Error hop: txt-bad-answers', lines: ['bad_answers.csv: document_id, llm_json,', 'err_desc, for an answer that will not parse'] },
    { at: 4, link: 'sets', role: 'result', iconName: 'table-2', title: 'The fields it keeps', lines: ['document_id, document_type, title, summary,', 'bullet_points, key_takeaways, action_items'] },
    { at: 5, link: 'out', role: 'write', iconName: 'file-output', title: 'summaries.csv', lines: ['one row per answer that parsed,', 'beside the .ktr'] },
  ],
});
d.write(import.meta.url);
