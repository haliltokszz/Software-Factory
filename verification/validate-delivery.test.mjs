import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash, randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync, readdirSync, statSync, copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateDelivery} from './validate-delivery.mjs';
import {environmentWithoutRtk} from './test-path.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const issue = {repository:'owner/factory', number:7};
const candidateSha = 'a'.repeat(40);
const check = {id:'unit', repoId:'app', args:[process.execPath,'--test'], cwdRelative:'.', acceptanceId:'AC-01', kind:'local', required:true};

function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), 'factory-delivery-'));
  t.after(() => rmSync(directory, {recursive:true, force:true}));
  const checkout = join(directory, 'app');
  const runsDirectory = join(directory, 'runs');
  mkdirSync(checkout);
  mkdirSync(join(checkout,'tests'));
  mkdirSync(join(checkout,'tests','fixtures'));
  writeFileSync(join(checkout,'package.json'),'{"name":"fixture-app","scripts":{"test":"node --test"}}\n');
  writeFileSync(join(checkout,'tests','suite.test.js'),'test("fixture",()=>{});\n');
  writeFileSync(join(checkout,'tests','fixtures','input.json'),'{"value":1}\n');
  writeFileSync(join(checkout,'tests','collision-\uFFFD.test.js'),'test("replacement",()=>{});\n');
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
  const testSurfacePath=join(directory,'test-surface.json');
  const input = {registry,work,scopePath,approvedScopeHash:scopeHash,checkoutRoots:{app:realpathSync(checkout)},runsDirectory,runs:[],testSurfacePath};
  freezeTestSurface(input);
  const reviewDirectory=join(directory,'reviews');
  mkdirSync(reviewDirectory);
  function refreshReviewReports() {
    const testSurfaceSha256=input.testSurfaceSha256;
    const candidates=input.work.candidates;
    const reports={};
    for(const axis of ['spec','coding']) {
      const report={axis,decision:'pass',issue,packageVersion:input.work.packageVersion,scopeHash:input.work.scopeHash,testSurfaceSha256,candidates};
      const bytes=Buffer.from(JSON.stringify(report),'utf8');
      const path=join(reviewDirectory,`${axis}.json`);
      writeFileSync(path,bytes);
      reports[axis]={path,sha256:digest(bytes)};
    }
    input.reviewReports=reports;
    return reports;
  }
  refreshReviewReports();
  Object.defineProperty(input,'refreshReviewReports',{value:refreshReviewReports});
  const ledgerPairs = [];

  function record(overrides = {}, output = 'test passed\n') {
    const id = randomUUID();
    const sequence = ledgerPairs.length + 1;
    const outputPath = join(runsDirectory, `${id}.txt`);
    const recordFile = `${id}.json`;
    writeFileSync(outputPath, output);
    const value = {
      checkId:'unit',issue,packageVersion:'1',repository:'owner/app',cwd:realpathSync(checkout),
      commandArgs:check.args,startedAt:'2026-11-27T10:00:00Z',endedAt:'2026-11-27T10:00:01Z',
      beforeSha:input.work.candidates[0].sha,afterSha:input.work.candidates[0].sha,cleanBefore:true,cleanAfter:true,
      exitCode:0,timedOut:false,outputPath,outputSha256:digest(readFileSync(outputPath)),...overrides
    };
    value.sequence = sequence;
    value.scopeHash = input.work.scopeHash;
    const rawResult = JSON.stringify(value);
    const startFile = `attempt-${String(sequence).padStart(8,'0')}.json`;
    const start = {sequence,checkId:'unit',recordFile,issue,packageVersion:'1',scopeHash:input.work.scopeHash,beforeSha:input.work.candidates[0].sha};
    const rawStart = JSON.stringify(start);
    writeFileSync(join(runsDirectory,startFile),rawStart);
    writeFileSync(join(runsDirectory,recordFile),rawResult);
    input.runs.push({checkId:'unit',recordFile});
    ledgerPairs.push([digest(rawStart),digest(rawResult)]);
    const ledgerBytes = Buffer.from(JSON.stringify(ledgerPairs), 'utf8');
    input.ledgerReceipt = {count:ledgerPairs.length,sha256:digest(ledgerBytes)};
    return {recordFile,outputPath};
  }
  return {input,record,scopePath,checkout,directory,runsDirectory,testSurfacePath,refreshReviewReports};
}

function freezeTestSurface(input) {
  const root=input.checkoutRoots.app;
  const files=[];
  function visit(directory) {
    for(const name of readdirSync(directory).sort()) {
      const absolute=join(directory,name);
      if(statSync(absolute).isDirectory()) visit(absolute);
      else {
        const path=absolute.slice(root.length+1).replaceAll('\\','/');
        if(path.startsWith('tests/') || path==='package.json') files.push({path,sha256:digest(readFileSync(absolute))});
      }
    }
  }
  visit(root);
  files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  const manifest={issue:input.work.issue,packageVersion:input.work.packageVersion,scopeHash:input.work.scopeHash,repositories:[{repoId:'app',paths:['tests/','package.json'],files}]};
  const raw=Buffer.from(JSON.stringify(manifest),'utf8');
  writeFileSync(input.testSurfacePath,raw);
  input.testSurfaceSha256=digest(raw);
  return manifest;
}

function freezeChecks(input,checks) {
  input.work.checks=checks;
  writeFileSync(input.scopePath,`# CTO 2\n\nAC-01: When a request arrives, the app shall respond.\n\n\`\`\`factory-checks\n${JSON.stringify(checks)}\n\`\`\`\n`);
  const hash=digest(readFileSync(input.scopePath));
  input.work.scopeHash=hash;
  input.work.approvals[0].scopeHash=hash;
  input.approvedScopeHash=hash;
  freezeTestSurface(input);
  input.refreshReviewReports?.();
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

test('rejects an omitted failed tail even when runs points to an earlier success',t=>{
  const {input,record} = fixture(t);
  record();
  record({exitCode:1});
  input.runs.pop();
  assert.equal(validateDelivery(input).ok,false);
});

test('accepts recovery only when the complete history retains earlier failures',t=>{
  const {input,record} = fixture(t);
  record({exitCode:1});
  record();
  assert.equal(validateDelivery(input).ok,true);
});

test('rejects reordered references even when every on-disk attempt is valid',t=>{
  const {input,record} = fixture(t);
  record();
  record();
  input.runs.reverse();
  assert.equal(validateDelivery(input).ok,false);
});

test('rejects deletion of tail start and result files while the saved receipt is unchanged',t=>{
  const {input,record,runsDirectory} = fixture(t);
  record();
  const tail = record({exitCode:1});
  const receipt = structuredClone(input.ledgerReceipt);
  input.runs.pop();
  rmSync(join(runsDirectory,'attempt-00000002.json'));
  rmSync(join(runsDirectory,tail.recordFile));
  rmSync(tail.outputPath);
  assert.deepEqual(input.ledgerReceipt,receipt);
  assert.equal(validateDelivery(input).ok,false);
});

test('rejects a missing earlier result even when the latest attempt succeeds',t=>{
  const {input,record,runsDirectory} = fixture(t);
  const earlier = record({exitCode:1});
  record();
  rmSync(join(runsDirectory,earlier.recordFile));
  assert.equal(validateDelivery(input).ok,false);
});

test('rejects an incomplete start marker without a final result',t=>{
  const {input,record,runsDirectory} = fixture(t);
  record();
  writeFileSync(join(runsDirectory,'attempt-00000002.json'),JSON.stringify({sequence:2,checkId:'unit'}));
  assert.equal(validateDelivery(input).ok,false);
});

test('rejects unexpected files in the dedicated runs directory',t=>{
  const {input,record,runsDirectory} = fixture(t);
  record();
  writeFileSync(join(runsDirectory,'notes.txt'),'unbound evidence');
  assert.equal(validateDelivery(input).ok,false);
});

test('rejects absent required evidence and required nonlocal checks',t=>{
  const {input} = fixture(t);
  assert.equal(validateDelivery(input).ok,false);
  freezeChecks(input,[{...check,kind:'manual'}]);
  assert.equal(validateDelivery(input).ok,false);
});

test('accepts a recorded check from a separate approved feature worktree',t=>{
  const {input,record,directory,checkout} = fixture(t);
  const worktree=join(directory,'feature-worktree');
  mkdirSync(worktree);
  input.checkoutRoots.app=realpathSync(worktree);
  copyFileSync(join(checkout,'package.json'),join(worktree,'package.json'));
  mkdirSync(join(worktree,'tests'));
  mkdirSync(join(worktree,'tests','fixtures'));
  copyFileSync(join(checkout,'tests','suite.test.js'),join(worktree,'tests','suite.test.js'));
  copyFileSync(join(checkout,'tests','fixtures','input.json'),join(worktree,'tests','fixtures','input.json'));
  copyFileSync(join(checkout,'tests','collision-\uFFFD.test.js'),join(worktree,'tests','collision-\uFFFD.test.js'));
  freezeTestSurface(input);
  input.refreshReviewReports?.();
  record({cwd:realpathSync(worktree)});
  assert.equal(validateDelivery(input).ok,true);
  assert.notEqual(input.registry.products[0].repositories[0].localPath,input.checkoutRoots.app);
});

test('QA freeze permits product source changes outside the selected QA surface',t=>{
  const {input,record,checkout}=fixture(t);
  mkdirSync(join(checkout,'src'));
  writeFileSync(join(checkout,'src','app.js'),'export const value = 2;\n');
  record();
  assert.deepEqual(validateDelivery(input),{ok:true,errors:[]});
});

for(const [label,mutate] of [
  ['changed test bytes',checkout=>writeFileSync(join(checkout,'tests','suite.test.js'),'test("changed",()=>{});\n')],
  ['added test file',checkout=>writeFileSync(join(checkout,'tests','added.test.js'),'test("added",()=>{});\n')],
  ['deleted test file',checkout=>rmSync(join(checkout,'tests','suite.test.js'))],
  ['renamed test file with identical bytes',checkout=>{const bytes=readFileSync(join(checkout,'tests','suite.test.js'));rmSync(join(checkout,'tests','suite.test.js'));writeFileSync(join(checkout,'tests','renamed.test.js'),bytes);}],
  ['changed fixture bytes',checkout=>writeFileSync(join(checkout,'tests','fixtures','input.json'),' {"value":1}\n')],
  ['added nested fixture',checkout=>{mkdirSync(join(checkout,'tests','fixtures','nested'));writeFileSync(join(checkout,'tests','fixtures','nested','extra.json'),'{}\n');}]
]) test(`QA freeze rejects ${label}`,t=>{
  const {input,record,checkout}=fixture(t); record(); mutate(checkout);
  assert.equal(validateDelivery(input).ok,false);
});

for(const [label,mutate] of [
  ['missing manifest path',input=>{delete input.testSurfacePath;}],
  ['tampered manifest digest',input=>{writeFileSync(input.testSurfacePath,'{}');}],
  ['wrong job manifest',input=>{const manifest=JSON.parse(readFileSync(input.testSurfacePath,'utf8'));manifest.packageVersion='other';writeFileSync(input.testSurfacePath,JSON.stringify(manifest));input.testSurfaceSha256=digest(readFileSync(input.testSurfacePath));}],
  ['wrong repository manifest',input=>{const manifest=JSON.parse(readFileSync(input.testSurfacePath,'utf8'));manifest.repositories[0].repoId='other';writeFileSync(input.testSurfacePath,JSON.stringify(manifest));input.testSurfaceSha256=digest(readFileSync(input.testSurfacePath));}],
  ['incomplete manifest membership',input=>{const manifest=JSON.parse(readFileSync(input.testSurfacePath,'utf8'));manifest.repositories[0].files.pop();writeFileSync(input.testSurfacePath,JSON.stringify(manifest));input.testSurfaceSha256=digest(readFileSync(input.testSurfacePath));}]
]) test(`QA freeze rejects ${label}`,t=>{
  const {input,record}=fixture(t); record(); mutate(input);
  assert.equal(validateDelivery(input).ok,false);
});

test('QA freeze detects invalid UTF-8 pathname colliding with replacement character text on POSIX', {skip:process.platform==='win32'}, t=>{
  const {input,record,checkout}=fixture(t);
  record();
  const prefix=Buffer.from(`${checkout}/tests/`,'utf8');
  const suffix=Buffer.from('.test.js','utf8');
  const invalidName=Buffer.concat([prefix,Buffer.from('collision-','utf8'),Buffer.from([0xff]),suffix]);
  writeFileSync(invalidName,'test("invalid byte name",()=>{});\n');
  assert.equal(validateDelivery(input).ok,false);
});

test('delivery CLI exits 1 when the frozen QA surface no longer matches checkout bytes',t=>{
  const {input,record,directory,checkout}=fixture(t);
  const inputFile=join(directory,'delivery.json');
  const moduleFile=fileURLToPath(new URL('./validate-delivery.mjs',import.meta.url));
  record();
  writeFileSync(inputFile,JSON.stringify(input));
  assert.equal(spawnSync(process.execPath,[moduleFile,'--input',inputFile],{encoding:'utf8',shell:false}).status,0);
  writeFileSync(join(checkout,'tests','suite.test.js'),'test("mutated",()=>{});\n');
  const failed=spawnSync(process.execPath,[moduleFile,'--input',inputFile],{encoding:'utf8',shell:false});
  assert.equal(failed.status,1,failed.stdout+failed.stderr);
});

test('freeze CLI writes the manifest exclusively and prints its raw-byte SHA-256',t=>{
  const {input,checkout,directory,scopePath}=fixture(t);
  const moduleFile=fileURLToPath(new URL('./validate-delivery.mjs',import.meta.url));
  const outputPath=join(directory,'frozen-test-surface.json');
  const freezeInput=join(directory,'freeze-input.json');
  writeFileSync(freezeInput,JSON.stringify({registry:input.registry,work:input.work,scopePath,approvedScopeHash:input.approvedScopeHash,checkoutRoots:{app:realpathSync(checkout)},testSurfacePaths:{app:['tests/','package.json']},testSurfacePath:outputPath}));
  const success=spawnSync(process.execPath,[moduleFile,'--freeze-tests',freezeInput],{encoding:'utf8',shell:false});
  assert.equal(success.status,0,success.stderr);
  const manifestBytes=readFileSync(outputPath);
  assert.deepEqual(JSON.parse(success.stdout),{sha256:digest(manifestBytes)});
  const second=spawnSync(process.execPath,[moduleFile,'--freeze-tests',freezeInput],{encoding:'utf8',shell:false});
  assert.notEqual(second.status,0,'existing manifest must not be overwritten');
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

test('delivery requires two distinct passing review axes bound to raw report bytes',t=>{
  const mutations=[
    value=>{delete value.reviewReports;},
    value=>{delete value.reviewReports.spec;},
    value=>{delete value.reviewReports.coding;},
    value=>{value.reviewReports.spec={path:value.reviewReports.spec.path};},
    value=>{writeFileSync(value.reviewReports.spec.path,readFileSync(value.reviewReports.spec.path,'utf8')+' ');},
    value=>{const report=JSON.parse(readFileSync(value.reviewReports.spec.path,'utf8'));report.axis='coding';const bytes=Buffer.from(JSON.stringify(report));writeFileSync(value.reviewReports.spec.path,bytes);value.reviewReports.spec.sha256=digest(bytes);},
    value=>{const report=JSON.parse(readFileSync(value.reviewReports.spec.path,'utf8'));report.decision='needs-work';const bytes=Buffer.from(JSON.stringify(report));writeFileSync(value.reviewReports.spec.path,bytes);value.reviewReports.spec.sha256=digest(bytes);},
    value=>{const report=JSON.parse(readFileSync(value.reviewReports.spec.path,'utf8'));report.issue={repository:'other/factory',number:7};const bytes=Buffer.from(JSON.stringify(report));writeFileSync(value.reviewReports.spec.path,bytes);value.reviewReports.spec.sha256=digest(bytes);},
    value=>{const report=JSON.parse(readFileSync(value.reviewReports.spec.path,'utf8'));report.packageVersion='old';const bytes=Buffer.from(JSON.stringify(report));writeFileSync(value.reviewReports.spec.path,bytes);value.reviewReports.spec.sha256=digest(bytes);},
    value=>{const report=JSON.parse(readFileSync(value.reviewReports.spec.path,'utf8'));report.scopeHash='f'.repeat(64);const bytes=Buffer.from(JSON.stringify(report));writeFileSync(value.reviewReports.spec.path,bytes);value.reviewReports.spec.sha256=digest(bytes);},
    value=>{const report=JSON.parse(readFileSync(value.reviewReports.spec.path,'utf8'));report.testSurfaceSha256='f'.repeat(64);const bytes=Buffer.from(JSON.stringify(report));writeFileSync(value.reviewReports.spec.path,bytes);value.reviewReports.spec.sha256=digest(bytes);},
    value=>{const report=JSON.parse(readFileSync(value.reviewReports.spec.path,'utf8'));report.candidates=[];const bytes=Buffer.from(JSON.stringify(report));writeFileSync(value.reviewReports.spec.path,bytes);value.reviewReports.spec.sha256=digest(bytes);}
  ];
  for(const mutate of mutations) {
    const {input,record}=fixture(t);
    record();
    mutate(input);
    assert.equal(validateDelivery(input).ok,false,'invalid review reports must block delivery');
  }
  const {input,record}=fixture(t);
  record();
  assert.deepEqual(validateDelivery(input),{ok:true,errors:[]});
});

test('delivery CLI accepts valid reports and exits 1 for stale, changed, or missing reports',t=>{
  const {input,record,directory}=fixture(t);
  const inputFile=join(directory,'delivery.json');
  const moduleFile=fileURLToPath(new URL('./validate-delivery.mjs',import.meta.url));
  record();
  const run=()=>spawnSync(process.execPath,[moduleFile,'--input',inputFile],{encoding:'utf8',shell:false});
  writeFileSync(inputFile,JSON.stringify(input));
  assert.equal(run().status,0);
  const spec={...input.reviewReports.spec};
  const raw=readFileSync(spec.path);
  writeFileSync(spec.path,Buffer.concat([raw,Buffer.from(' ')]));
  const changedStatus=run().status;
  writeFileSync(spec.path,raw);
  writeFileSync(spec.path,'{');
  const malformedBytes=readFileSync(spec.path);
  input.reviewReports.spec.sha256=digest(malformedBytes);
  writeFileSync(inputFile,JSON.stringify(input));
  const malformedStatus=run().status;
  writeFileSync(spec.path,raw);
  input.reviewReports.spec.sha256=spec.sha256;
  const missing={...input,reviewReports:{coding:input.reviewReports.coding}};
  writeFileSync(inputFile,JSON.stringify(missing));
  const missingStatus=run().status;
  assert.deepEqual({changedStatus,malformedStatus,missingStatus},{changedStatus:1,malformedStatus:1,missingStatus:1},'changed bytes, matching-digest invalid JSON and missing report must exit 1');
});

test('delivery CLI rejects an old candidate SHA with a matching valid report digest',t=>{
  const {input,record,directory}=fixture(t);
  const inputFile=join(directory,'delivery.json');
  const moduleFile=fileURLToPath(new URL('./validate-delivery.mjs',import.meta.url));
  record();
  const spec=input.reviewReports.spec;
  const staleReport=JSON.parse(readFileSync(spec.path,'utf8'));
  staleReport.candidates[0].sha='b'.repeat(40);
  const staleBytes=Buffer.from(JSON.stringify(staleReport),'utf8');
  writeFileSync(spec.path,staleBytes);
  input.reviewReports.spec.sha256=digest(staleBytes);
  writeFileSync(inputFile,JSON.stringify(input));
  const staleResult=spawnSync(process.execPath,[moduleFile,'--input',inputFile],{encoding:'utf8',shell:false});
  assert.equal(staleResult.status,1,staleResult.stdout+staleResult.stderr);
  assert.match(staleResult.stderr,/candidate/i,'stale candidate report should identify the candidate binding failure');
});

function walkthroughFixture(t) {
  const {input,record,directory,checkout}=fixture(t);
  const git=(...args)=>{
    const result=spawnSync('git',args,{cwd:checkout,encoding:'utf8',shell:false});
    assert.equal(result.status,0,result.stderr);
    return result.stdout.trim();
  };
  git('init','-q');
  git('config','user.email','qa@example.invalid');
  git('config','user.name','QA Fixture');
  mkdirSync(join(checkout,'src'));
  writeFileSync(join(checkout,'src','app.cjs'),'const value = 1;\nconst stable = true;\nconst preserved = 7;\n');
  git('add','src/app.cjs'); git('commit','-qm','base');
  const baseSha=git('rev-parse','HEAD');
  writeFileSync(join(checkout,'src','app.cjs'),'const value = 2;\nconst stable = false;\nconst preserved = 7;\n');
  git('add','src/app.cjs'); git('commit','-qm','candidate');
  const sha=git('rev-parse','HEAD');
  input.work.candidates=[{repoId:'app',sha,artifactId:null}];
  const fence='`'.repeat(3);
  const scope=`# CTO 2\n\nAC-01: When a request arrives, the app shall respond.\nAC-02: When a request is invalid, the app shall reject it.\n\n${fence}factory-checks\n${JSON.stringify([check])}\n${fence}\n\n${fence}factory-walkthrough\n${JSON.stringify({baseShas:{app:baseSha},acceptance:[{acceptanceId:'AC-01',checkId:'unit',passLine:'ok 1 - AC-01 responds'},{acceptanceId:'AC-02',checkId:'unit',passLine:'ok 2 - AC-02 rejects'}]})}\n${fence}\n`;
  writeFileSync(input.scopePath,scope);
  const scopeHash=digest(readFileSync(input.scopePath));
  input.work.scopeHash=scopeHash; input.approvedScopeHash=scopeHash; input.work.approvals[0].scopeHash=scopeHash;
  freezeTestSurface(input);
  input.refreshReviewReports();
  const evidence=record({},'ok 1 - AC-01 responds\nok 2 - AC-02 rejects\n');
  const inputPath=join(directory,'walkthrough.json');
  const moduleFile=fileURLToPath(new URL('./validate-delivery.mjs',import.meta.url));
  const run=()=>spawnSync(process.execPath,[moduleFile,'--walkthrough',inputPath],{env:environmentWithoutRtk(),encoding:'utf8',shell:false});
  input.walkthrough={rows:[{acceptanceId:'AC-01',path:'src/app.cjs',line:1,side:'new',recordFile:evidence.recordFile},{acceptanceId:'AC-02',path:'src/app.cjs',line:2,side:'new',recordFile:evidence.recordFile}]};
  const save=()=>writeFileSync(inputPath,JSON.stringify(input));
  return {input,record,directory,checkout,sha,baseSha,evidence,run,save,inputPath,git};
}

test('RTK AC-01 walkthrough CLI reports the exact changed line and current candidate SHA without RTK on PATH',t=>{
  const f=walkthroughFixture(t); f.save();
  const result=f.run();
  assert.equal(result.status,0,result.stdout+result.stderr);
  assert.match(result.stdout,/AC-01/);
  assert.match(result.stdout,new RegExp(f.sha));
  assert.match(result.stdout,/const value = 2;/);
  assert.match(result.stdout,/ok 1 - AC-01 responds/);
});

test('walkthrough rejects absent, unrelated and duplicate acceptance rows',t=>{
  for(const rows of [[],[{acceptanceId:'AC-01',path:'src/app.cjs',line:1,side:'new',recordFile:'x.json'}],[{acceptanceId:'AC-02',path:'src/app.cjs',line:1,side:'new',recordFile:'x.json'},{acceptanceId:'AC-02',path:'src/app.cjs',line:1,side:'new',recordFile:'x.json'}]]) {
    const f=walkthroughFixture(t); f.input.walkthrough.rows=rows; f.save(); const result=f.run(); assert.equal(result.status,1,result.stderr); assert.match(result.stderr,/walkthrough|acceptance/i);
  }
});

test('walkthrough rejects unchanged lines, wrong paths, wrong candidate SHA, and wrong old/new side',t=>{
  const mutations=[
    row=>{row.line=3;},
    row=>{row.path='other.cjs';},
    (row,input)=>{input.work.candidates[0].sha='b'.repeat(40);input.refreshReviewReports();},
    row=>{row.side='context';}
  ];
  for(const mutate of mutations) { const f=walkthroughFixture(t); mutate(f.input.walkthrough.rows[0],f.input); f.save(); const result=f.run(); assert.equal(result.status,1,result.stderr); assert.match(result.stderr,/walkthrough|candidate/i); }
});

test('walkthrough requires the latest verified check and one real pass line',t=>{
  for(const output of ['ok 1 - AC-01 responds\nok 1 - AC-01 responds\nok 2 - AC-02 rejects\n','ok 1 - AC-01 responds\n# SKIP unavailable\n']) {
    const f=walkthroughFixture(t); const latest=f.record({},output); f.input.walkthrough.rows.forEach(row=>row.recordFile=latest.recordFile); f.save(); const result=f.run(); assert.equal(result.status,1,result.stderr); assert.match(result.stderr,/pass|result|output|unique|AC-02/i);
  }
  const f=walkthroughFixture(t); f.input.walkthrough.rows[0].recordFile='00000000-0000-0000-0000-000000000000.json'; f.save(); const result=f.run(); assert.equal(result.status,1,result.stderr); assert.match(result.stderr,/ledger|record|latest|missing|run/i);
});

test('walkthrough accepts an exact removed line and rejects a candidate HEAD that moved',t=>{
  const removed=walkthroughFixture(t); removed.input.walkthrough.rows[0].side='old'; removed.save();
  const removedResult=removed.run(); assert.equal(removedResult.status,0,removedResult.stdout+removedResult.stderr);
  const stale=walkthroughFixture(t); stale.git('checkout','-q',stale.baseSha); stale.save();
  assert.equal(stale.run().status,1);
});

test('walkthrough rejects a real Git submodule pointer entry',t=>{
  const f=walkthroughFixture(t);
  f.git('update-index','--add','--cacheinfo',`160000,${'a'.repeat(40)},module`);
  f.git('commit','-qm','gitlink');
  const sha=f.git('rev-parse','HEAD');
  f.input.work.candidates[0].sha=sha;
  f.input.refreshReviewReports();
  const evidence=f.record({},'ok 1 - AC-01 responds\nok 2 - AC-02 rejects\n');
  f.input.walkthrough.rows.forEach(row=>{row.path='module';row.line=1;row.side='new';row.recordFile=evidence.recordFile;});
  f.save();
  const result=f.run();
  assert.equal(result.status,1,result.stdout+result.stderr);
  assert.match(result.stderr,/submodule pointer/i);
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
