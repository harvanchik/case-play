import { mkdirSync, writeFileSync } from 'node:fs';
import { auditBatch } from '../tests/helpers/referee-audit';
const seed = Number(process.argv[2] ?? 20261501); const label = process.argv[3] ?? 'round-1';
const result = auditBatch(seed);
mkdirSync('tmp/referee-audits', { recursive: true });
writeFileSync('tmp/referee-audits/' + label + '.json', JSON.stringify(result, null, 2));
const grouped: Record<string, number[]> = {};
for (const f of result.findings) (grouped[f.code] ??= []).push(f.play);
console.log(JSON.stringify({ seed, plays: result.plays.length, affected: new Set(result.findings.map(f => f.play)).size, findings: grouped }, null, 2));

process.exitCode = result.findings.length ? 1 : 0;
