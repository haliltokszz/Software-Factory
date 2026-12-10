import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, relative, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readAttemptLedger } from './run-ledger.mjs';
import { environmentWithoutRtk } from './test-path.mjs';

const root = resolve(import.meta.dirname, '..');
const cli = join(root, 'verification', 'record-check.mjs');
const issue = { repository: 'owner/factory', number: 1 };
const hash = value => createHash('sha256').update(value).digest('hex');

function fixture(t) {
  const base = mkdtempSync(join(tmpdir(), 'factory-check-'));
  const allowed = resolve(tmpdir());
  assert.ok(relative(allowed, base) && !relative(allowed, base).startsWith(`..${sep}`), 'fixture must stay under tempdir');
  t.after(() => { const target = resolve(base); assert.ok(target.startsWith(`${allowed}${sep}`)); rmSync(target, { recursive: true, force: true }); });
  const run = (cwd, args) => {
    const result = spawnSync('git', args, { cwd, encoding: 'utf8', shell: false });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  const repo = join(base, 'repo'); mkdirSync(repo);
  run(repo, ['init', '-b', 'main']);
  run(repo, ['config', 'user.name', 'Factory Fixture']); run(repo, ['config', 'user.email', 'fixture@example.invalid']);
  run(repo, ['config', 'status.showUntrackedFiles', 'no']);
  writeFileSync(join(repo, '.gitignore'), 'runs/\n'); writeFileSync(join(repo, 'app.txt'), 'baseline');
  run(repo, ['add', '.']); run(repo, ['commit', '-m', 'fixture']);
  run(repo, ['remote', 'add', 'main', 'https://github.com/owner/app.git']);
  const work = join(base, 'work'); run(repo, ['worktree', 'add', '-b', 'approved', work, 'main']);
  const head = run(work, ['rev-parse', 'HEAD']);
  const check = { id: 'test', repoId: 'app', args: [process.execPath, '-e', 'require("node:fs").writeFileSync(process.argv[1],"started"); console.log("started")', join(base, 'started')], cwdRelative: '.', acceptanceId: 'AC1', kind: 'local', required: true };
  const scopePath = join(base, 'scope.md');
  const scope = `AC-1\n\n\`\`\`factory-checks\n${JSON.stringify([check])}\n\`\`\`\n`;
  writeFileSync(scopePath, scope);
  const registry = { schemaVersion: 1, factory: { localPath: base, repository: 'owner/factory', remoteName: 'origin', defaultBranch: 'main', codexProjectId: null, projectUrl: null }, products: [{ id: 'product', name: 'Product', entry: 'existing', repositories: [{ id: 'app', localPath: repo, repository: 'owner/app', remoteName: 'main', defaultBranch: 'main', stack: 'node', verificationCommands: [{ id: 'test', cwdRelative: '.', args: check.args, required: true, environmentNote: 'fixture', status: 'verified' }], releaseTrigger: 'manual', access: 'verified' }] }] };
  const record = { issue, productId: 'product', packageVersion: '1', scopeHash: hash(scope), stage: 'ready', priority: 1, repoIds: ['app'], dependsOn: [], approvals: [{ gate: 2, issue, packageVersion: '1', scopeHash: hash(scope), humanMessageRef: 'codex:human:fixture', candidates: [], environment: null }], allowedPaths: { app: ['src/'] }, checks: [check], candidates: [{ repoId: 'app', sha: head, artifactId: null }], checkpoint: { completedStep: 'design', nextStep: 'verify', worktrees: [{ repoId: 'app', path: work, branch: 'approved', headSha: head }], taskRef: null, prRefs: [], repairCount: 0, infraRetryCount: 0, blocker: null, lastNotificationKey: null } };
  const input = { checkId: 'test', issue, packageVersion: '1', repository: 'owner/app', cwd: work, args: check.args, outputDirectory: join(work, 'runs'), timeoutMs: 10000, registry, work: record, scopePath, approvedScopeHash: hash(scope) };
  const call = (value = input) => {
    const inputPath = join(base, 'input.json'); writeFileSync(inputPath, JSON.stringify(value));
    return spawnSync(process.execPath, [cli, '--input', inputPath], { cwd: root, env: environmentWithoutRtk(), encoding: 'utf8', shell: false });
  };
  const approveArgs = args => {
    check.args = args; input.args = args; input.work.checks[0].args = args;
    input.registry.products[0].repositories[0].verificationCommands[0].args = args;
    const updated = scope.replace(/(```factory-checks\n)[\s\S]*?(\n```)/, `$1${JSON.stringify([{ ...check, args }])}$2`);
    writeFileSync(scopePath, updated); const digest = hash(updated);
    input.work.scopeHash = digest; input.work.approvals[0].scopeHash = digest; input.approvedScopeHash = digest;
  };
  return { base, repo, work, head, scopePath, scope, check, input, run, call, approveArgs };
}

test('RTK AC-01 approved linked worktree runs the exact direct command and records evidence without RTK on PATH', t => {
  const f = fixture(t), result = f.call();
  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(join(f.base, 'started')));
  const recordPath = result.stdout.trim(); const saved = JSON.parse(readFileSync(recordPath, 'utf8'));
  assert.equal(saved.exitCode, 0); assert.equal(saved.cleanBefore, true); assert.equal(saved.cleanAfter, true);
  assert.equal(saved.beforeSha, f.head); assert.equal(saved.afterSha, f.head);
  assert.deepEqual(saved.commandArgs, f.check.args);
  const bytes = readFileSync(saved.outputPath); assert.equal(saved.outputSha256, hash(bytes));
  assert.equal(readFileSync(join(f.base, 'started'), 'utf8'), 'started');
  assert.match(bytes.toString(), /started/);
});

test('RTK AC-02 executes and records an approved executable with no arguments', t => {
  const f = fixture(t), args = [process.execPath];
  f.approveArgs(args);
  const result = f.call();
  assert.equal(result.status, 0, result.stderr);
  const saved = JSON.parse(readFileSync(result.stdout.trim(), 'utf8'));
  assert.deepEqual(saved.commandArgs, args);
  assert.equal(saved.exitCode, 0);
});

test('RTK AC-02 records failure for a frozen legacy command when RTK is absent', t => {
  const f = fixture(t), args = ['proxy', ...f.check.args];
  f.approveArgs(args);
  const result = f.call();
  assert.equal(result.status, 1, result.stderr);
  assert.equal(existsSync(join(f.base, 'started')), false);
  const ledger = readAttemptLedger(f.input.outputDirectory);
  assert.equal(ledger.receipt.count, 1);
  const saved = ledger.attempts[0].record;
  assert.deepEqual(saved.commandArgs, args);
  assert.notEqual(saved.exitCode, 0);
  assert.equal(saved.timedOut, false);
  assert.equal(saved.beforeSha, f.head);
  assert.equal(saved.afterSha, f.head);
  assert.match(readFileSync(saved.outputPath, 'utf8'), /rtk.*ENOENT/i);
});

test('legacy-shaped input cannot start a command without trusted context', t => {
  const f = fixture(t); const { registry, work, scopePath, approvedScopeHash, ...legacy } = f.input;
  const result = f.call(legacy);
  assert.equal(result.status, 2, result.stderr); assert.match(result.stderr, /BLOCKED/);
  assert.equal(existsSync(join(f.base, 'started')), false);
});

const rejected = (name, mutate) => test(name, t => {
  const f = fixture(t); mutate(f);
  const result = f.call();
  assert.equal(existsSync(join(f.base, 'started')), false, 'preflight must reject before the command creates its marker');
  assert.equal(result.status, 2, result.stderr); assert.match(result.stderr, /BLOCKED/);
});

rejected('rejects dirty tracked worktree', f => writeFileSync(join(f.work, 'app.txt'), 'dirty'));
rejected('rejects staged changes', f => { writeFileSync(join(f.work, 'app.txt'), 'staged'); f.run(f.work, ['add', 'app.txt']); });
rejected('rejects untracked files even when Git hides them in status', f => { f.run(f.repo, ['config', 'status.showUntrackedFiles', 'no']); writeFileSync(join(f.work, 'untracked'), 'x'); });
rejected('rejects a different branch at the approved HEAD', f => f.run(f.work, ['checkout', '-b', 'other']));
rejected('rejects detached HEAD', f => f.run(f.work, ['checkout', '--detach']));
rejected('rejects a changed HEAD on the approved branch', f => { f.run(f.work, ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', `core.hooksPath=${join(f.base, 'no-hooks')}`, 'commit', '--allow-empty', '-m', 'new head']); });
rejected('rejects a changed registered remote identity', f => f.run(f.work, ['remote', 'set-url', 'main', 'https://github.com/other/app.git']));
rejected('rejects a different exact cwd inside the same worktree', f => { mkdirSync(join(f.work, 'sub')); f.input.cwd = join(f.work, 'sub'); });
rejected('rejects a changed raw approved scope hash', f => { writeFileSync(f.scopePath, f.scope + '\nchanged\n'); });
rejected('rejects changed requested argv against approved check', f => { f.input.args.push('unapproved'); });
rejected('rejects a check definition that differs from frozen scope', f => { f.input.work.checks[0].args.push('different'); });
rejected('rejects a different linked checkout', f => { f.input.cwd = f.repo; });

test('preserves launched command failure status', t => {
  const f = fixture(t); f.approveArgs([process.execPath, '-e', 'process.exit(7)']);
  const result = f.call(); assert.equal(result.status, 1);
  assert.equal(JSON.parse(readFileSync(result.stdout.trim(), 'utf8')).exitCode, 7);
});

test('writes the real command result when the post-run Git snapshot fails', t => {
  const f = fixture(t);
  // Corrupt only this temporary linked worktree's .git pointer after the child
  // succeeds. The committed repository and all paths outside the fixture stay untouched.
  const gitFile = join(f.work, '.git');
  f.approveArgs([process.execPath, '-e', `require('node:fs').renameSync(${JSON.stringify(gitFile)}, ${JSON.stringify(`${gitFile}.hidden`)}); console.log('child completed')`]);
  const result = f.call();
  assert.equal(result.status, 1, result.stderr);
  const recordPath = result.stdout.trim();
  assert.ok(recordPath.endsWith('.json'), `expected JSON record path, got ${result.stdout}`);
  const saved = JSON.parse(readFileSync(recordPath, 'utf8'));
  assert.equal(saved.exitCode, 0);
  assert.equal(saved.afterSha, null);
  assert.equal(saved.cleanAfter, null);
  assert.ok(saved.snapshotError);
  const bytes = readFileSync(saved.outputPath);
  assert.equal(saved.outputSha256, hash(bytes));
  assert.match(bytes.toString(), /child completed/);
});

test('preserves post-check SHA change evidence', t => {
  const f = fixture(t);
  const script = `require("node:child_process").spawnSync("git",["-c","user.name=Fixture","-c","user.email=fixture@example.invalid","-c",${JSON.stringify(`core.hooksPath=${join(f.base, 'no-hooks')}`)},"commit","--allow-empty","-m","during-check"],{cwd:process.cwd(),shell:false})`;
  f.approveArgs([process.execPath, '-e', script]); const result = f.call();
  assert.equal(result.status, 0, result.stderr); const saved = JSON.parse(readFileSync(result.stdout.trim(), 'utf8'));
  assert.notEqual(saved.beforeSha, saved.afterSha);
});

test('RTK AC-02 launches and records literal empty, whitespace and metacharacter arguments', t => {
  const f = fixture(t);
  const literalArgs = ['', '   ', 'literal; $(ignored) & value'];
  const args = [process.execPath, '-e', 'console.log(JSON.stringify(process.argv.slice(1)))', ...literalArgs];
  f.approveArgs(args);
  const result = f.call(); assert.equal(result.status, 0, result.stderr);
  const saved = JSON.parse(readFileSync(result.stdout.trim(), 'utf8'));
  assert.deepEqual(saved.commandArgs, args);
  assert.deepEqual(JSON.parse(readFileSync(saved.outputPath, 'utf8')), literalArgs);
});
