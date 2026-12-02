// carte-flow running daily-load.json against the Carte master: the lab's
// stand-in for the Tray.io workflow. It is the figure in
// 04-trayio-integration/guide.md, part 2, after the table that reads the
// workflow file, so a learner sees the steps before running them.
//
// Facts it encodes (04-trayio-integration part 2, carte-flow.py,
// daily-load.json):
//   - The trigger: a schedule every 120 seconds (serve), or one run (run);
//     the payload's values, or the workflow's defaults, fill
//     {{payload.customer_id}} and {{payload.load_date}}.
//   - http-client-1: GET /kettle/executeJob/ with
//     job=/opt/pentaho/etl/LoadCustomer.kjb, level=Basic, CUSTOMER_ID,
//     LOAD_DATE; the Authorization header from the authentication file
//     ~/.carte-flow/auth/carte.json, never from the workflow.
//   - Carte starts the job on its own thread and answers at once with
//     webresult OK, Job started and the job's <id>.
//   - script-1: jobId from <id>.
//   - loop-1: GET jobStatus name=LoadCustomer, id=jobId, xml=Y, every 5
//     seconds, until Finished, Finished (with errors) or Stopped; the
//     job reads Waiting, then Running, then Finished after ~20 s.
//   - notify-1: OK: Pentaho ETL job completed successfully, or the error
//     message, appended to ~/.carte-flow/notifications.log.
//
// Colors: blue carte-flow (the tool you use), amber the Carte master,
// slate the authentication file (a supporting store of credentials).
//
// Run from this folder:   node carte-flow-run.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';
import { lanes, msg, note } from './sequence.mjs';

const d = new Diagram(800, 700);
const TOP = 16, H = 668;

const [cf, cm] = lanes(d, {
  top: TOP, height: H, cols: [
    { x: 16, w: 372, role: 'tool', iconName: 'cloud', title: 'carte-flow, your lab machine', sub: 'python3 carte-flow.py run daily-load.json' },
    { x: 412, w: 372, role: 'check', iconName: 'network', title: 'Carte master', sub: '10.0.1.40:9001' },
  ],
});

function loop(y, h, title) {
  d.under.push(`<rect x="24" y="${y}" width="752" height="${h}" rx="8" fill="none" stroke="#b45309" stroke-width="1.4" stroke-dasharray="6 4"/>`);
  d.under.push(`<rect x="24" y="${y}" width="330" height="24" rx="8" fill="#fef3c7" stroke="#b45309" stroke-width="1.4"/>`);
  d.under.push(`<text x="36" y="${y + 17}" font-size="12.5" font-weight="700" fill="#78350f">${title}</text>`);
}

note(d, cf, 100, ['trigger: run once, or every 120 s;', 'payload or defaults']);
note(d, cf, 160, ['Authorization: Basic, from', '~/.carte-flow/auth/carte.json']);

msg(d, cf, cm, 226, ['1  http-client-1: GET executeJob', 'job=/opt/pentaho/etl/LoadCustomer.kjb', 'CUSTOMER_ID, LOAD_DATE']);
note(d, cm, 290, ['starts the job on', 'its own thread']);
msg(d, cm, cf, 346, ['2  webresult: OK, Job started,', 'and the job’s <id>'], { dashed: true });

note(d, cf, 404, ['3  script-1:', 'jobId from <id>']);

loop(442, 178, 'loop-1: until Finished or Stopped');
msg(d, cf, cm, 494, ['4  GET jobStatus', 'name=LoadCustomer, id=jobId']);
msg(d, cm, cf, 548, ['5  status_desc: Waiting,', 'Running, then Finished'], { dashed: true });
note(d, cf, 596, ['wait 5 s']);

note(d, cf, 652, ['6  notify-1: OK, or ERROR with', 'the status, to notifications.log']);

d.write(import.meta.url);
