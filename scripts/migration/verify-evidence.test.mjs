import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs, verifyEvidence } from './verify-evidence.mjs';

const sha = 'a'.repeat(40);
async function removeFixture(directory) {
    const resolved = path.resolve(directory);
    if (path.dirname(resolved) !== path.resolve(os.tmpdir()) || !path.basename(resolved).startsWith('migration')) {
        throw new Error('Refusing to remove a directory outside the named temporary test fixtures');
    }
    await rm(resolved, { recursive: true, force: true });
}
async function fixture(t) {
    const root = await mkdtemp(path.join(os.tmpdir(), 'migration evidence '));
    t.after(() => removeFixture(root));
    await writeFile(path.join(root, 'result.log'), 'Synthetic tooling fixture, not an application test\n');
    const digest = createHash('sha256').update('Synthetic tooling fixture, not an application test\n').digest('hex');
    const profile = { schemaVersion: 1, id: 'isolated-test', status: 'approved', requiredGates: ['browser'], requiredDecisions: ['scope'] };
    const record = {
        schemaVersion: 1, sourceSha: sha, targetId: profile.id,
        decisions: [{ id: 'scope', status: 'approved', owner: 'fixture-owner', rationale: 'Synthetic unit test only', sourceSha: sha }],
        gates: [{ id: 'browser', status: 'pass', command: 'Synthetic verifier fixture only', observedAt: '2026-12-07T10:00:00Z', sourceSha: sha, targetId: profile.id, artifacts: [{ path: 'result.log', sha256: digest }] }],
        acceptance: { status: 'approved', reviewer: 'fixture-reviewer', sourceSha: sha },
    };
    return { root, profile, record, options: { expectedSha: sha, evidenceRoot: root } };
}

test('accepts a consistent synthetic record, including paths with spaces', async t => {
    const f = await fixture(t);
    assert.deepEqual(await verifyEvidence(f.profile, f.record, f.options), []);
});

test('rejects mixed source SHAs and target identities', async t => {
    const f = await fixture(t);
    f.record.gates[0].sourceSha = 'b'.repeat(40);
    f.record.gates[0].targetId = 'different-instance';
    const errors = await verifyEvidence(f.profile, f.record, f.options);
    assert.ok(errors.some(e => e.includes('source SHA mismatch')));
    assert.ok(errors.some(e => e.includes('target mismatch')));
});

test('rejects an altered artifact despite a claimed passing result', async t => {
    const f = await fixture(t);
    await writeFile(path.join(f.root, 'result.log'), 'changed');
    assert.ok((await verifyEvidence(f.profile, f.record, f.options)).some(e => e.includes('hash mismatch')));
});

test('rejects missing, duplicate and unexecuted mandatory gates', async t => {
    const f = await fixture(t);
    f.profile.requiredGates.push('scheduler');
    f.record.gates[0].status = 'not-run';
    f.record.gates.push(structuredClone(f.record.gates[0]));
    const errors = await verifyEvidence(f.profile, f.record, f.options);
    assert.ok(errors.some(e => e.includes('Missing required')));
    assert.ok(errors.some(e => e.includes('Duplicate identifiers')));
    assert.ok(errors.some(e => e.includes('did not pass')));
});

test('rejects pending support/acceptance and unapproved target profile', async t => {
    const f = await fixture(t);
    f.profile.status = 'example-not-approved';
    f.record.decisions[0].status = 'pending';
    f.record.acceptance.status = 'pending';
    const errors = await verifyEvidence(f.profile, f.record, f.options);
    assert.ok(errors.some(e => e.includes('profile is not approved')));
    assert.ok(errors.some(e => e.includes('approved decision')));
    assert.ok(errors.some(e => e.includes('Independent acceptance')));
});

test('rejects a stale overall record and stale reviewer approval', async t => {
    const f = await fixture(t);
    f.record.sourceSha = 'b'.repeat(40);
    f.record.acceptance.sourceSha = 'b'.repeat(40);
    const errors = await verifyEvidence(f.profile, f.record, f.options);
    assert.ok(errors.some(e => e.includes('Record sourceSha')));
    assert.ok(errors.some(e => e.includes('Independent acceptance')));
});

test('rejects malformed schemas, timestamps and command records', async t => {
    const f = await fixture(t);
    assert.ok((await verifyEvidence({}, f.record, f.options)).length);
    assert.ok((await verifyEvidence(f.profile, null, f.options)).length);
    f.record.gates[0].observedAt = 'yesterday';
    f.record.gates[0].command = '';
    const errors = await verifyEvidence(f.profile, f.record, f.options);
    assert.ok(errors.some(e => e.includes('timestamp')));
    assert.ok(errors.some(e => e.includes('command')));
});

test('rejects existing outside artifacts and absolute paths', async t => {
    const f = await fixture(t);
    f.record.gates[0].artifacts[0].path = '../outside.log';
    assert.ok((await verifyEvidence(f.profile, f.record, f.options)).length);
    f.record.gates[0].artifacts[0].path = 'C:\\outside.log';
    assert.ok((await verifyEvidence(f.profile, f.record, f.options)).some(e => e.includes('relative local path')));
    const sibling = await mkdtemp(path.join(path.dirname(f.root), 'migration-sibling-'));
    t.after(() => removeFixture(sibling));
    await writeFile(path.join(sibling, 'outside.log'), 'outside');
    f.record.gates[0].artifacts[0].path = `../${path.basename(sibling)}/outside.log`;
    assert.ok((await verifyEvidence(f.profile, f.record, f.options)).some(e => e.includes('escapes evidence')));
});

test('CLI initialization starts pending, refuses overwrite and fails acceptance closed', async t => {
    const f = await fixture(t);
    const profilePath = path.join(f.root, 'target.json');
    const recordPath = path.join(f.root, 'pending.json');
    await writeFile(profilePath, JSON.stringify(f.profile));
    const init = fileURLToPath(new URL('./init-evidence.mjs', import.meta.url));
    const verify = fileURLToPath(new URL('./verify-evidence.mjs', import.meta.url));
    const args = [init, '--profile', profilePath, '--sha', sha, '--out', recordPath];
    assert.equal(spawnSync(process.execPath, args).status, 0);
    assert.equal(spawnSync(process.execPath, args).status, 2);
    const result = spawnSync(process.execPath, [verify, '--profile', profilePath, '--expected-sha', sha, recordPath], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /not-run/);
    assert.match(result.stderr, /Independent acceptance/);
});

test('rejects ambiguous CLI options', () => {
    assert.throws(() => parseArgs(['--sha', 'a', '--sha', 'b'], ['sha']));
    assert.throws(() => parseArgs(['--unknown', 'a'], ['sha']));
    assert.throws(() => parseArgs(['--sha'], ['sha']));
});
