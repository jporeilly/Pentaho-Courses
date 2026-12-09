// Overview of Row-level Isolation: how a Dynamic Schema Processor works.
// A sequence, Analyzer | Data source | Mondrian | Processor, of what
// happens when an EMEA analyst opens the tenant-aware cube, numbered as
// the five steps of the lesson's table. It sits after that table under
// "How a Dynamic Schema Processor Works" in
// 03-overview-of-row-level-isolation/guide.md; the table stays.
//
// Facts it encodes:
//   - Lesson 03, "How a Dynamic Schema Processor Works": a DSP is a Java
//     class, named on an analysis data source, that Mondrian calls with
//     the schema's text before it parses it; it can read the user's
//     session and roles, and return a changed schema. The five steps:
//       1. the schema is published with a placeholder where the tenant
//          belongs, "TERRITORY" = '%TENANT%' in a table's SQL filter;
//       2. a user opens Analyzer on the data source, whose
//          DynamicSchemaProcessor parameter names the class;
//       3. Mondrian passes the schema text to the class, which finds the
//          user's tenant and replaces %TENANT% with EMEA;
//       4. Mondrian parses the result as an ordinary schema and adds each
//          table's filter to the WHERE clause of every SQL query on that
//          table;
//       5. with UseContentChecksum=true, Mondrian caches the processed
//          schema under a checksum of its text, so each tenant gets one
//          cached schema, shared by all its users.
//   - Lesson 03, "How the Two Differ": a user in no tenant, or in two,
//     gets no rows; the DSP writes NO_TENANT.
//   - Lesson 04: the data source is SteelWheelsTenant (cube TenantSales,
//     on the SampleData connection); the class is
//     com.pentaho.training.tenant.TenantSchemaProcessor; resolveTenant
//     returns the `tenant` session attribute when set, otherwise the code
//     from the user's one role named `Tenant <code>`, and NO_TENANT with
//     none or more than one. The filters sit on ORDERFACT and on
//     CUSTOMER_W_TER, e.g. "CUSTOMER_W_TER"."TERRITORY" = '%TENANT%'.
//     emea_analyst sees one row, EMEA, with Sales of 5,008,224.
//
// Run from this folder:   node dsp-sequence.svg.mjs
// It writes dsp-sequence.svg here and ../images/dsp-sequence.png at twice
// the size.
import { Diagram } from '../../../../scripts/diagram-kit.mjs';
import { lanes, msg, note } from './sequence.mjs';

const W = 800;
const d = new Diagram(W, 800);
const TOP = 16, H = 636;

// The four actors, as lanes of equal width. Analyzer blue (the tool the
// analyst uses), the data source slate (a supporting definition: the
// schema and its parameters), Mondrian and the processor violet (the
// engine, and the class that transforms its input). The processor's
// lane is a little wider, for the class name under its title.
const [an, ds, mo, dsp] = lanes(d, {
  top: TOP, height: H, cols: [
    { x: 16, w: 172, role: 'tool', iconName: 'chart-column', title: 'Analyzer', sub: 'as emea_analyst' },
    { x: 204, w: 172, role: 'support', iconName: 'file-cog', title: 'Data source', sub: 'SteelWheelsTenant' },
    { x: 392, w: 172, role: 'engine', iconName: 'cog', title: 'Mondrian', sub: 'parses and queries' },
    { x: 580, w: 204, role: 'engine', iconName: 'code', title: 'The processor', sub: 'TenantSchemaProcessor' },
  ],
});

// Step 1, before anyone signs in: the published schema carries the
// placeholder in its table filters. A note on the data source's lifeline.
// The kit sizes a pill at 6.3px a character, a little narrow for quotes
// and capitals, so these labels pad themselves with spaces each side.
note(d, ds, 92, ['1  published schema:', "   TERRITORY = '%TENANT%'   "]);

// Step 2: the analyst opens the cube. The request crosses the data
// source's lane, so its pill sits between the data source and Mondrian
// lifelines. The data source's DynamicSchemaProcessor parameter (a note
// on its lifeline) then tells Mondrian which class to call.
msg(d, an, mo, 150, ['2  open TenantSales'], { lx: 384 });
note(d, ds, 206, [' DynamicSchemaProcessor ', 'parameter']);
msg(d, ds, mo, 256, 'names the class', { dashed: true });

// Step 3: Mondrian hands the schema text to the class, which works out
// the tenant on its own lifeline and hands back the changed text.
msg(d, mo, dsp, 306, ['3  the schema text']);
note(d, dsp, 366, ['the tenant session', 'variable, else the one', 'Tenant <code> role']);
msg(d, dsp, mo, 432, ["   '%TENANT%' becomes   ", "'EMEA'"], { dashed: true });

// Steps 4 and 5, Mondrian's own work on its lifeline: parse, put the
// filters into every query, and cache one schema per tenant.
note(d, mo, 500, ["4  parse; each table's", 'filter in the WHERE of', 'every query on that table']);
note(d, mo, 568, ['5  UseContentChecksum:', 'one schema per tenant']);

// The answer goes back to Analyzer, crossing the data source's lane.
msg(d, mo, an, 618, ["EMEA's rows: 5,008,224"], { dashed: true, lx: 384 });

// Underneath, two bars: the SQL every query on the customer table now
// carries (green, the database it runs against), and what a user with no
// single tenant gets (red, a reject).
const B1 = TOP + H + 16;
d.bar({ x: 16, y: B1, w: W - 32, h: 62, role: 'store', iconName: 'database', title: 'SampleData: every query on the table is filtered',
  line: `WHERE ... "CUSTOMER_W_TER"."TERRITORY" = 'EMEA'` });
const B2 = B1 + 62 + 12;
d.bar({ x: 16, y: B2, w: W - 32, h: 62, role: 'reject', iconName: 'circle-x', title: 'No tenant role, or two: NO_TENANT',
  line: 'the processor writes a code no row has, so the user sees no rows' });

// Size the canvas to the last bar's foot.
d.h = B2 + 62 + 16;

d.write(import.meta.url);
