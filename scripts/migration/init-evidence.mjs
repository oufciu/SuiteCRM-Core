import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { checkProfile, parseArgs } from './verify-evidence.mjs';

async function main() {
    const { options, positional } = parseArgs(process.argv.slice(2), ['profile', 'sha', 'out']);
    if (!options.profile || !/^[a-f0-9]{40}$/i.test(options.sha ?? '') || !options.out || positional.length) {
        throw new Error('Usage: node init-evidence.mjs --profile target.json --sha FULL_SHA --out record.json');
    }
    const profile = JSON.parse(await readFile(options.profile, 'utf8'));
    const errors = checkProfile(profile);
    if (errors.length) throw new Error(errors.join('\n'));
    const record = {
        schemaVersion: 1,
        sourceSha: options.sha,
        targetId: profile.id,
        decisions: profile.requiredDecisions.map(id => ({ id, status: 'pending', owner: null, rationale: null, sourceSha: options.sha })),
        gates: profile.requiredGates.map(id => ({ id, status: 'not-run', sourceSha: options.sha, targetId: profile.id, command: null, observedAt: null, artifacts: [] })),
        acceptance: { status: 'pending', reviewer: null, sourceSha: options.sha },
    };
    await mkdir(path.dirname(path.resolve(options.out)), { recursive: true });
    await writeFile(options.out, `${JSON.stringify(record, null, 2)}\n`, { flag: 'wx' });
    console.log(`Created pending record: ${options.out}`);
}

main().catch(error => { console.error(error.message); process.exitCode = 2; });
