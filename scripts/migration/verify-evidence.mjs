import { createHash } from 'node:crypto';
import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SHA = /^[a-f0-9]{40}$/i;
const DIGEST = /^[a-f0-9]{64}$/i;
const text = value => typeof value === 'string' && value.trim().length > 0;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const sameSha = (a, b) => typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase();

export function checkProfile(profile) {
    const errors = [];
    if (!object(profile) || profile.schemaVersion !== 1 || !text(profile.id)) {
        return ['Profile requires schemaVersion 1 and a nonempty id'];
    }
    for (const field of ['requiredGates', 'requiredDecisions']) {
        const values = profile[field];
        if (!Array.isArray(values) || !values.length || values.some(v => !text(v)) || new Set(values).size !== values.length) {
            errors.push(`Profile ${field} must contain unique nonempty identifiers`);
        }
    }
    return errors;
}

export async function verifyEvidence(profile, record, { expectedSha, evidenceRoot }) {
    const errors = checkProfile(profile);
    if (errors.length) return errors;
    if (!SHA.test(expectedSha ?? '')) return ['Expected source SHA must be a full 40-character Git SHA'];
    if (!object(record) || record.schemaVersion !== 1) return ['Record requires schemaVersion 1'];
    if (!sameSha(record.sourceSha, expectedSha)) errors.push('Record sourceSha differs from expected source SHA');
    if (record.targetId !== profile.id) errors.push('Record targetId differs from profile id');
    if (profile.status !== 'approved') errors.push('Target profile is not approved');

    for (const [field, required] of [['gates', profile.requiredGates], ['decisions', profile.requiredDecisions]]) {
        const items = record[field];
        if (!Array.isArray(items) || items.some(v => !object(v) || !text(v.id))) {
            errors.push(`Record ${field} must be an array of objects with identifiers`);
            continue;
        }
        if (new Set(items.map(v => v.id)).size !== items.length) {
            errors.push(`Duplicate identifiers in ${field}`);
        }
        for (const id of required) {
            const item = items.find(v => v.id === id);
            if (!item) { errors.push(`Missing required ${field} entry: ${id}`); continue; }
            if (!sameSha(item.sourceSha, expectedSha)) errors.push(`${id}: source SHA mismatch`);
            if (field === 'decisions') {
                if (item.status !== 'approved' || !text(item.owner) || !text(item.rationale)) {
                    errors.push(`${id}: requires approved decision, owner and rationale`);
                }
                continue;
            }
            if (item.status !== 'pass') errors.push(`${id}: mandatory gate did not pass (${item.status ?? 'missing'})`);
            if (item.targetId !== profile.id) errors.push(`${id}: target mismatch`);
            if (!text(item.command)) errors.push(`${id}: missing command or exercised flow`);
            if (!text(item.observedAt) || !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(item.observedAt) || Number.isNaN(Date.parse(item.observedAt))) {
                errors.push(`${id}: missing valid ISO timestamp with timezone`);
            }
            if (!Array.isArray(item.artifacts) || !item.artifacts.length) {
                errors.push(`${id}: missing artifact evidence`);
                continue;
            }
            for (const artifact of item.artifacts) {
                if (!object(artifact) || !text(artifact.path) || !DIGEST.test(artifact.sha256 ?? '')) {
                    errors.push(`${id}: malformed artifact path/hash`);
                    continue;
                }
                const portable = artifact.path.replaceAll('\\', '/');
                if (path.isAbsolute(portable) || path.win32.isAbsolute(portable) || portable.includes(':')) {
                    errors.push(`${id}: artifact must use a relative local path`);
                    continue;
                }
                try {
                    const base = await realpath(evidenceRoot);
                    const file = await realpath(path.resolve(base, portable));
                    const relative = path.relative(base, file);
                    if (!relative || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
                        errors.push(`${id}: artifact escapes evidence directory`);
                        continue;
                    }
                    if (!(await stat(file)).isFile()) throw new Error('Artifact is not a regular file');
                    const hash = createHash('sha256').update(await readFile(file)).digest('hex');
                    if (hash !== artifact.sha256.toLowerCase()) errors.push(`${id}: artifact hash mismatch`);
                } catch {
                    errors.push(`${id}: artifact unavailable`);
                }
            }
        }
    }
    const acceptance = record.acceptance;
    if (!object(acceptance) || acceptance.status !== 'approved' || !text(acceptance.reviewer) || !sameSha(acceptance.sourceSha, expectedSha)) {
        errors.push('Independent acceptance must be approved by a named reviewer for the expected source SHA');
    }
    return errors;
}

export function parseArgs(args, names) {
    const options = {};
    const positional = [];
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg.startsWith('--')) {
            const key = arg.slice(2);
            if (!names.includes(key) || options[key] !== undefined || !args[i + 1] || args[i + 1].startsWith('--')) {
                throw new Error(`Unknown, duplicate or incomplete option: ${arg}`);
            }
            options[key] = args[++i];
        } else positional.push(arg);
    }
    return { options, positional };
}

async function main() {
    const { options, positional } = parseArgs(process.argv.slice(2), ['profile', 'expected-sha']);
    if (!options.profile || !options['expected-sha'] || positional.length !== 1) {
        throw new Error('Usage: node verify-evidence.mjs --profile target.json --expected-sha FULL_SHA record.json');
    }
    const profile = JSON.parse(await readFile(options.profile, 'utf8'));
    const record = JSON.parse(await readFile(positional[0], 'utf8'));
    const errors = await verifyEvidence(profile, record, {
        expectedSha: options['expected-sha'], evidenceRoot: path.dirname(path.resolve(positional[0])),
    });
    if (errors.length) {
        console.error('Migration acceptance record is incomplete or inconsistent:');
        for (const error of errors) console.error(`- ${error}`);
        process.exitCode = 1;
    } else console.log('Evidence consistency passed. This does not independently execute or certify the migration.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    main().catch(error => { console.error(error.message); process.exitCode = 2; });
}
