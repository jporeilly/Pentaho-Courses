// Before You Start, "How the pieces fit": the four things that run on the
// learner's machine for this course, the two optional Pentaho servers two
// labs add, and the ports they answer on.
//
// Facts it encodes (lesson 00):
//   - Pentaho Data Integration (Spoon) with the Pentaho GenAI plugin suite,
//     12 steps, bundle 1.2.0-157, one folder per plugin under
//     C:\Pentaho\design-tools\data-integration\plugins; every step needs a
//     Pentaho EE license with GenAI (GENAI-EE) rights.
//   - Every AI step names its server and model as ${OLLAMA_URL} and
//     ${MODEL_NAME}, which the setup writes into kettle.properties.
//   - Ollama on http://localhost:11434 with the course's two models:
//     gemma4:12b (answers the prompts, calls tools and reads images, with
//     thinking turned off; also the assistant's model) and
//     nomic-embed-text (embeddings). The models load into an NVIDIA GPU
//     with 12 GB or more, which Ollama must detect when it starts (the
//     environment check's "Ollama on the GPU" row); gemma4:12b needs
//     7.8 GB of it.
//   - PostgreSQL with pgvector in the Podman container pcm-pgvector, on
//     localhost:5433, database genai, user genai: the RAG vector store and
//     the database the LangExtract workshops load (and the capstone).
//   - Python 3.12 or later: the Key Concepts scripts, the LangExtract
//     service (http://localhost:8765), the MCP server retail_mcp_server.py
//     (Spoon starts it over standard input and output) and the assessment
//     agent (http://localhost:8000).
//   - The lab files under C:\Workshop-AI-Specialty, one folder per module.
//   - Google Chrome opens the services' pages: the LangExtract service's
//     /docs on 8765, the agent's /docs on 8000, and the Pentaho Server on
//     8080.
//   - Optional (PDI tab, step 4, and Ports and Logins): Pentaho Server 11
//     EE on http://localhost:8080/pentaho, user admin, only for Run on
//     Pentaho Server (lab 25), its repository PostgreSQL on 5432; Carte on
//     http://127.0.0.1:8081, user cluster, for Project: Pentaho MCP Server
//     (lab 29).
//
// Run from this folder:   node 00-the-machine.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const W = 800, BH = 56, GAP = 10, HEAD = 56;
const LX = 16, LW = 272, RX = 360, RW = W - 16 - RX;
const panelH = (n) => HEAD + n * (BH + GAP) - GAP + 12;

const oy = 16, py = oy + panelH(3) + 16, sy = py + panelH(1) + 16, xy = sy + panelH(3) + 16;
const H = xy + panelH(2) + 16;
const d = new Diagram(W, H);

// Spoon and what it carries, above Chrome. Spoon's panel ends below the
// Python panel's title strip; Chrome sits level with the three services it
// opens, so its arrows run straight across.
const LH = sy + 44 - 16, cy = 16 + LH + 14;
const lp = d.panel({ x: LX, y: 16, w: LW, h: LH, role: 'tool', iconName: 'workflow', title: 'Pentaho Data Integration', sub: 'Spoon, with the GenAI plugins' });
// Four boxes spread evenly down the panel, beside the three on the right.
const space = (LH - HEAD - 4 * 64) / 5;
const lb = (i, s) => d.box({ x: LX + 12, y: 16 + HEAD + space + i * (64 + space) - 8, w: LW - 24, h: 64, ...s });
lb(0, { role: 'tool', iconName: 'puzzle', title: 'GenAI plugin suite', lines: ['12 steps, version 1.2.0-157,', 'in data-integration\\plugins'] });
lb(1, { role: 'support', iconName: 'shield-check', title: 'License: GENAI-EE', lines: ['Pentaho EE, with GenAI rights;', 'every GenAI step checks it'] });
lb(2, { role: 'support', iconName: 'file-cog', title: 'kettle.properties', lines: ['OLLAMA_URL and MODEL_NAME,', 'read by every AI step'] });
lb(3, { role: 'source', iconName: 'folder-open', title: 'Lab files', lines: ['C:\\Workshop-AI-Specialty,', 'one folder per module'] });

// The services it calls, each in its own panel.
const rb = (y, i, s) => d.box({ x: RX + 12, y: y + HEAD + i * (BH + GAP), w: RW - 24, h: BH, ...s });
const op = d.panel({ x: RX, y: oy, w: RW, h: panelH(3), role: 'model', iconName: 'brain', title: 'Ollama', sub: 'http://localhost:11434: the local LLM server' });
rb(oy, 0, { role: 'model', iconName: 'brain', title: 'gemma4:12b, thinking off', lines: ['answers prompts, calls tools, reads images'] });
rb(oy, 1, { role: 'model', iconName: 'binary', title: 'nomic-embed-text', lines: ['turns text into embeddings'] });
rb(oy, 2, { role: 'support', iconName: 'cpu', title: 'NVIDIA GPU, 12 GB or more', lines: ['the models load here: Ollama must detect it'] });

const pp = d.panel({ x: RX, y: py, w: RW, h: panelH(1), role: 'store', iconName: 'database', title: 'PostgreSQL with pgvector', sub: 'Podman container pcm-pgvector, localhost:5433' });
rb(py, 0, { role: 'store', iconName: 'database', title: 'Database genai, user genai', lines: ['the vector store, the LangExtract tables, the capstone'] });

const sp = d.panel({ x: RX, y: sy, w: RW, h: panelH(3), role: 'server', iconName: 'server', title: 'Python 3.12', sub: 'the Key Concepts scripts and three lab services' });
rb(sy, 1, { role: 'server', iconName: 'server', title: 'LangExtract service', lines: ['http://localhost:8765, /docs in Chrome'] });
rb(sy, 0, { role: 'server', iconName: 'plug-zap', title: 'MCP server, retail_mcp_server.py', lines: ['Spoon starts it, over standard input and output'] });
rb(sy, 2, { role: 'server', iconName: 'bot', title: 'Assessment agent', lines: ['http://localhost:8000, /docs in Chrome'] });

const xp = d.panel({ x: RX, y: xy, w: RW, h: panelH(2), role: 'server', iconName: 'server', title: 'Optional: two Pentaho servers', sub: 'only for the labs that run transformations on them' });
rb(xy, 0, { role: 'server', iconName: 'server', title: 'Pentaho Server 11 EE (lab 25)', lines: ['http://localhost:8080/pentaho, user admin'] });
rb(xy, 1, { role: 'server', iconName: 'server-cog', title: 'Carte (lab 29)', lines: ['http://127.0.0.1:8081, user cluster'] });

// Spoon's calls, one arrow into each panel's title strip; dashed to the
// optional servers.
[op, pp, sp].forEach((p) => d.arrow({ x1: lp.r, y1: p.y + 28, x2: p.x - 3, y2: p.y + 28, straight: true }));
// Dashed to the optional servers: a branch off the arrow to Python, down
// the gap between the columns.
const gx = (lp.r + RX) / 2, gy = sp.y + 28;
d.edges.push(`<path d="M${gx} ${gy}L${gx} ${xp.y + 28}L${xp.x - 3} ${xp.y + 28}" fill="none" stroke="#64748b" stroke-width="1.7" stroke-dasharray="5 4" marker-end="url(#arrow)"/>`);

// Chrome, below Spoon: the pages a learner opens on three of the services.
const chp = d.panel({ x: LX, y: cy, w: LW, h: H - 16 - cy, role: 'browser', iconName: 'app-window', title: 'Google Chrome', sub: 'the pages the services serve' });
// One box per page, each level with the service that serves it.
const rowY = (y, i) => y + HEAD + i * (BH + GAP) + BH / 2;
[
  [rowY(sy, 1), 'localhost:8765/docs', "the LangExtract service's API page"],
  [rowY(sy, 2), 'localhost:8000/docs', "the agent's API page"],
  [rowY(xy, 0), 'localhost:8080/pentaho', 'the User Console (lab 25)'],
].forEach(([y, title, line]) => {
  const b = d.box({ x: LX + 12, y: y - BH / 2, w: LW - 24, h: BH, role: 'browser', iconName: 'app-window', title, lines: [line] });
  d.arrow({ x1: b.r, y1: y, x2: RX + 9, y2: y, straight: true });
});

d.write(import.meta.url);
