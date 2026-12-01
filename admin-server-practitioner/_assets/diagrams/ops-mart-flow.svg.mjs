// PDI Logging and the Operations Mart: from a run to a report.
// Facts it encodes, from workshops 30 and 38:
//   - The KETTLE_*_LOG_* variables in kettle.properties make every
//     transformation and job log to tables in the pentaho_dilogs schema of
//     the hibernate database (trans_logs, job_logs, step_logs and others),
//     through the live_logging_info connection.
//   - The Operations Mart ETL jobs in the repository
//     (Fill_in_DIM_DATE_and_DIM_TIME, Update_Logging_Datamart) load the
//     pentaho_operations_mart schema: dim_date, dim_time, fact_execution.
//   - Reports in Public > Pentaho Operations Mart > di_server (Last Run,
//     Failure Rate) read the mart.
// Run: node ops-mart-flow.svg.mjs
import { Diagram } from '../../../../scripts/diagram-kit.mjs';

const d = new Diagram(1112, 240);
const W = 184;
const H = 96;
const gap = 40;
const x = (i) => 16 + i * (W + gap);

const run = d.box({ x: x(0), y: 72, w: W, h: H, role: 'tool', iconName: 'workflow', title: 'PDI runs', lines: ['Spoon, Pan,', 'Kitchen, server'] });
const logs = d.box({ x: x(1), y: 72, w: W, h: H, role: 'store', iconName: 'scroll-text', title: 'pentaho_dilogs', lines: ['trans_logs,', 'job_logs, step_logs'] });
const etl = d.box({ x: x(2), y: 72, w: W, h: H, role: 'engine', iconName: 'shuffle', title: 'Ops Mart ETL', lines: ['the dimension and', 'datamart jobs'] });
const mart = d.box({ x: x(3), y: 72, w: W, h: H, role: 'store', iconName: 'table-2', title: 'operations mart', lines: ['dim_date, dim_time,', 'fact_execution'] });
const rep = d.box({ x: x(4), y: 72, w: W, h: H, role: 'browser', iconName: 'chart-column', title: 'Reports', lines: ['Last Run,', 'Failure Rate'] });

d.arrow({ x1: run.r, y1: run.cy, x2: logs.x - 3, y2: logs.cy, straight: true, label: ['logging', 'variables'], ly: 40 });
d.arrow({ x1: logs.r, y1: logs.cy, x2: etl.x - 3, y2: etl.cy, straight: true, label: ['read by'], ly: 48 });
d.arrow({ x1: etl.r, y1: etl.cy, x2: mart.x - 3, y2: mart.cy, straight: true, label: ['load'], ly: 48 });
d.arrow({ x1: mart.r, y1: mart.cy, x2: rep.x - 3, y2: rep.cy, straight: true, label: ['report on'], ly: 48 });
d.pill(x(1) + W / 2, 196, ['workshop 30: hibernate database']);
d.pill(x(3) + W / 2, 196, ['workshop 38: hibernate database']);

d.write(import.meta.url);
