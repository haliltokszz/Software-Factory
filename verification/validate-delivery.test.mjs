import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash, randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateDelivery} from './validate-delivery.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const issue = {repository:'owner/factory', number:7};
const candidateSha = 'a'.repeat(40);
const check = {id:'unit', repoId:'app', args:['proxy','node','--test'], cwdRelative:'.', acceptanceId:'AC-01', kind:'local', required:true};

function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), 'factory-delivery-'));
  t.after(() => rmSync(directory, {recursive:true, force:true}));
  const checkout = join(directory, 'app');
  const runsDirectory = join(directory, 'runs');
  mkdirSync(checkout);
  mkdirSync(runsDirectory);

  const scopePath = join(directory, 'scope.md');
  const scope = `# CTO 2\n\nAC-01: When a request arrives, the app shall respond.\n\n\`\`\`factory-checks\n${JSON.stringify([check])}\n\`\`\`\n`;
  writeFileSync(scopePath, scope);
  const scopeHash = digest(readFileSync(scopePath));
  const work = {
    issue, productId:'product', packageVersion:'1', scopeHash, stage:'verifying', priority:1,
    repoIds:['app'], dependsOn:[], allowedPaths:{app:['src/']}, checks:[check],
    candidates:[{repoId:'app',sha:candidateSha,artifactId:null}],
    approvals:[{gate:2,issue,packageVersion:'1',scopeHash,humanMessageRef:'codex:human:1',candidates:[],environment:null}],
    checkpoint:{completedStep:'implement',nextStep:'verify',worktrees:[],taskRef:null,prRefs:[],repairCount:0,infraRetryCount:0,blocker:null,lastNotificationKey:null}
  };
  const registry = {
    schemaVersion:1,
    factory:{localPath:directory,repository:'owner/factory',remoteName:'origin',defaultBranch:'main',codexProjectId:null,projectUrl:null},
    products:[{id:'product',name:'Product',entry:'existing',repositories:[{
      id:'app',localPath:checkout,repository:'owner/app',remoteName:'origin',defaultBranch:'main',stack:'node',
      verificationCommands:[{id:'unit',cwdRelative:'.',args:check.args,required:true,environmentNote:'fixture',status:'verified'}],
      releaseTrigger:'manual',access:'verified'
    }]}]
  };
  const input = {registry,work,scopePath,approvedScopeHash:scopeHash,checkoutRoots:{app:realpathSync(checkout)},runsDirectory,runs:[]};

  function record(overrides = {}, output = 'test passed\n') {
    const id = randomUUID();
    const outputPath = join(runsDirectory, `${id}.txt`);
    const recordFile = `${id}.json`;
    writeFileSync(outputPath, output);
    const value = {
      checkId:'unit',issue,packageVersion:'1',repository:'owner/app',cwd:realpathSync(checkout),
      commandArgs:check.args,startedAt:'2026-11-27T10:00:00Z',endedAt:'2026-11-27T10:00:01Z',
      beforeSha:candidateSha,afterSha:candidateSha,cleanBefore:true,cleanAfter:true,
      exitCode:0,timedOut:false,outputPath,outputSha256:digest(readFileSync(outputPath)),...overrides
    };
    writeFileSync(join(runsDirectory,recordFile),JSON.stringify(value));
    input.runs.push({checkId:'unit',recordFile});
    return {recordFile,outputPath};
  }
  return {input,record,scopePath,checkout,directory};
}

function freezeChecks(input,checks) {
  input.work.checks=checks;
  writeFileSync(input.scopePath,`# CTO 2\n\nAC-01: When a request arrives, the app shall respond.\n\n\`\`\`factory-checks\n${JSON.stringify(checks)}\n\`\`\`\n`);
  const hash=digest(readFileSync(input.scopePath));
  input.work.scopeHash=hash;
  input.work.approvals[0].scopeHash=hash;
  input.approvedScopeHash=hash;
}

test('accepts the latest required local check bound to approved scope and output bytes',t=>{
  const {input,record} = fixture(t);
  record();
  assert.deepEqual(validateDelivery(input),{ok:true,errors:[]});
});

test('rejects a later failed check despite an earlier successful record',t=>{
  const {input,record} = fixture(t);
  record();
  record({exitCode:1});
  assert.equal(validateDelivery(input).ok,false);
});

test('rejects absent required evidence and required nonlocal checks',t=>{
  const {input} = fixture(t);
  assert.equal(validateDelivery(input).ok,false);
  freezeChecks(input,[{...check,kind:'manual'}]);
  assert.equal(validateDelivery(input).ok,false);
});

test('accepts a recorded check from a separate approved feature worktree',t=>{
  const {input,record,directory} = fixture(t);
  const worktree=join(directory,'feature-worktree');
  mkdirSync(worktree);
  input.checkoutRoots.app=realpathSync(worktree);
  record({cwd:realpathSync(worktree)});
  assert.equal(validateDelivery(input).ok,true);
  assert.notEqual(input.registry.products[0].repositories[0].localPath,input.checkoutRoots.app);
});

test('rejects a frozen package with no required check or no candidate',t=>{
  const {input,record} = fixture(t);
  record();
  freezeChecks(input,[{...check,required:false}]);
  assert.equal(validateDelivery(input).ok,false);
  freezeChecks(input,[check]);
  input.work.candidates=[];
  assert.equal(validateDelivery(input).ok,false);
});

test('CLI accepts the same owned input and rejects a failed latest record',t=>{
  const {input,record,directory} = fixture(t);
  const inputFile=join(directory,'delivery.json');
  const moduleFile=fileURLToPath(new URL('./validate-delivery.mjs',import.meta.url));
  record();
  writeFileSync(inputFile,JSON.stringify(input));
  const success=spawnSync(process.execPath,[moduleFile,'--input',inputFile],{encoding:'utf8',shell:false});
  assert.equal(success.status,0,success.stderr);
  record({exitCode:1});
  writeFileSync(inputFile,JSON.stringify(input));
  const failed=spawnSync(process.execPath,[moduleFile,'--input',inputFile],{encoding:'utf8',shell:false});
  assert.equal(failed.status,1,failed.stdout);
});

test('rejects dirty, stale and wrong command records even when exit code is zero',t=>{
  for(const overrides of [
    {cleanBefore:false}, {afterSha:'b'.repeat(40)}, {commandArgs:['proxy','node','--version']},
    {checkId:'another-check'}, {cwd:join(tmpdir(),'different-checkout')}
  ]) {
    const {input,record} = fixture(t);
    record(overrides);
    assert.equal(validateDelivery(input).ok,false,JSON.stringify(overrides));
  }
});

test('rechecks scope digest and exact approved check definitions',t=>{
  const {input,record,scopePath} = fixture(t);
  record();
  input.approvedScopeHash = 'b'.repeat(64);
  assert.equal(validateDelivery(input).ok,false);
  input.approvedScopeHash = input.work.scopeHash;
  input.work.checks = [{...check,args:['proxy','node','--version']}];
  assert.equal(validateDelivery(input).ok,false);
  input.work.checks = [check];
  writeFileSync(scopePath,readFileSync(scopePath,'utf8')+'\n');
  assert.equal(validateDelivery(input).ok,false);
});

test('rejects changed or missing raw output and a record pointing at a different file',t=>{
  const {input,record} = fixture(t);
  const {outputPath} = record();
  writeFileSync(outputPath,'changed bytes\n');
  assert.equal(validateDelivery(input).ok,false);
  rmSync(outputPath);
  assert.equal(validateDelivery(input).ok,false);
  record({outputPath:join(tmpdir(),'foreign-output.txt')});
  assert.equal(validateDelivery(input).ok,false);
});

test('rejects ambiguous or escaped run references',t=>{
  const {input,record} = fixture(t);
  const {recordFile} = record();
  input.runs.push({checkId:'unit',recordFile});
  assert.equal(validateDelivery(input).ok,false);
  input.runs[1].recordFile = '../outside.json';
  assert.equal(validateDelivery(input).ok,false);
});
