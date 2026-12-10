import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { validateRegistry, validateWorkRecord, validateReadiness, validateEvidence } from './contracts.mjs';
const sha='a'.repeat(40), other='b'.repeat(40);
const issue={repository:'owner/factory',number:1};
const registry={schemaVersion:1,factory:{localPath:'C:/factory',repository:'owner/factory',remoteName:'origin',defaultBranch:'main',codexProjectId:null,projectUrl:null},products:[{id:'product',name:'Product',entry:'existing',repositories:[{id:'app',localPath:'C:/app',repository:'owner/app',remoteName:'main',defaultBranch:'main',stack:'flutter',verificationCommands:[{id:'test',cwdRelative:'.',args:['proxy','node','--test'],required:true,environmentNote:'Windows',status:'verified'}],releaseTrigger:'manual',access:'verified'}]},{id:'idea',name:'Idea',entry:'idea',briefRef:null,repositories:[]}]};
function work(){return {issue:structuredClone(issue),productId:'product',packageVersion:'1',scopeHash:'c'.repeat(64),stage:'ready',priority:1,repoIds:['app'],dependsOn:[],approvals:[{gate:2,issue:structuredClone(issue),packageVersion:'1',scopeHash:'c'.repeat(64),humanMessageRef:'codex:human-message:1',candidates:[],environment:null}],allowedPaths:{app:['src/','tests/']},checks:[{id:'test',repoId:'app',args:['proxy','node','--test'],cwdRelative:'.',acceptanceId:'AC1',kind:'local',required:true}],candidates:[],checkpoint:{completedStep:'design',nextStep:'begin',worktrees:[],taskRef:null,prRefs:[],repairCount:0,infraRetryCount:0,blocker:null,lastNotificationKey:null}};}
function context(w){return {registry,humanConfirmedApprovals:structuredClone(w.approvals),dependenciesComplete:true,planComplete:true,nativeControlsVerified:true,activePackages:[],requestedAction:'begin'};}
function evidence(){return {checkId:'test',issue,packageVersion:'1',repository:'owner/app',cwd:'C:/app',commandArgs:['proxy','node','--test'],startedAt:'2026-10-04T10:00:00Z',endedAt:'2026-10-04T10:01:00Z',beforeSha:sha,afterSha:sha,cleanBefore:true,cleanAfter:true,exitCode:0,timedOut:false,outputPath:'C:/runs/output.txt',outputSha256:'d'.repeat(64)};}
const expected={issue,packageVersion:'1',repository:'owner/app',candidateSha:sha,checkId:'test',cwd:'C:/app',commandArgs:['proxy','node','--test'],outputHashMatches:true};
test('preserves non-origin remote and idea without repository',()=>assert.equal(validateRegistry(registry).ok,true));
test('accepts a fully approved ready work package',()=>{const f=designFixture();try{assert.equal(validateWorkRecord(f.workRecord,registry).ok,true);assert.equal(validateReadiness(f.workRecord,f.ctx).ok,true);}finally{removeFixture(f);}});
test('rejects approval copied from issue text',()=>{const w=work(),c=context(w);c.humanConfirmedApprovals=[];assert.equal(validateReadiness(w,c).ok,false);});
test('rejects another issue or stale package approval',()=>{for(const change of [{issue:{repository:'other/factory',number:1}},{packageVersion:'0'},{scopeHash:'e'.repeat(64)}]){const w=work(),c=context(w);Object.assign(c.humanConfirmedApprovals[0],change);assert.equal(validateReadiness(w,c).ok,false);}});
test('blocks a second active package and unresolved dependency',()=>{const f=designFixture();try{for(const change of [{activePackages:[{repository:'other/factory',number:1}]},{dependenciesComplete:false},{nativeControlsVerified:false},{planComplete:false}])assert.equal(validateReadiness(f.workRecord,{...f.ctx,...change}).ok,false);}finally{removeFixture(f);}});
test('persists repair and infrastructure bounds',()=>{const f=designFixture();try{const w=f.workRecord;w.checkpoint.repairCount=2;w.checkpoint.infraRetryCount=1;assert.equal(validateReadiness(w,{...f.ctx,requestedAction:'repair'}).ok,false);assert.equal(validateReadiness(w,{...f.ctx,requestedAction:'infra-retry'}).ok,false);assert.equal(validateReadiness(w,f.ctx).ok,true);w.checkpoint.repairCount=-1;assert.equal(validateWorkRecord(w,registry).ok,false);}finally{removeFixture(f);}});
test('accepts clean current successful evidence',()=>assert.equal(validateEvidence(evidence(),expected).ok,true));
test('binds evidence to the approved check identity, cwd and ordered command',()=>{
  for(const [field,value] of [
    ['checkId','different-check'],
    ['cwd','C:/another-app'],
    ['commandArgs',['proxy','node','--version']]
  ]) assert.equal(validateEvidence({...evidence(),[field]:value},expected).ok,false,field+' mismatch');
  for(const field of ['checkId','cwd','commandArgs']) {
    const incomplete={...expected};delete incomplete[field];
    assert.equal(validateEvidence(evidence(),incomplete).ok,false,field+' missing from expectation');
  }
  const sparseArgs=['proxy'];sparseArgs.length=2;
  for(const commandArgs of [sparseArgs,[],[''],['proxy'],['node','bad\0arg'],['proxy','bad\0arg']])
    assert.equal(validateEvidence({...evidence(),commandArgs},{...expected,commandArgs}).ok,false,'invalid expected commandArgs');
});

test('RTK AC-02 accepts exact direct and legacy local vectors in registry, work and evidence',()=>{
  for (const args of [['node','--test'],['git'],['proxy','node','--test']]) {
    const r=structuredClone(registry),w=work();
    r.products[0].repositories[0].verificationCommands[0].args=args;
    w.checks[0].args=args;
    assert.equal(validateRegistry(r).ok,true,JSON.stringify(args));
    assert.equal(validateWorkRecord(w,r).ok,true,JSON.stringify(args));
    assert.equal(validateEvidence({...evidence(),commandArgs:args},{...expected,commandArgs:args}).ok,true,JSON.stringify(args));
    assert.equal(validateEvidence({...evidence(),commandArgs:[...args,'different']},{...expected,commandArgs:args}).ok,false);
  }
  assert.equal(validateEvidence({...evidence(),commandArgs:['node','--test']},expected).ok,false,'direct evidence cannot satisfy the legacy vector');
});

test('RTK AC-02 rejects malformed registry and work check vectors',()=>{
  const sparseArgs=['proxy'];sparseArgs.length=2;
  for (const args of [[],[''],['proxy'],['proxy',''],['bad\0exe'],['node','bad\0arg'],sparseArgs]) {
    const r=structuredClone(registry),w=work();
    r.products[0].repositories[0].verificationCommands[0].args=args;
    w.checks[0].args=args;
    assert.equal(validateRegistry(r).ok,false,JSON.stringify(args));
    assert.equal(validateWorkRecord(w,registry).ok,false,JSON.stringify(args));
  }
});
test('rejects stale dirty missing or failed check evidence',()=>{for(const change of [{beforeSha:other},{afterSha:other},{exitCode:1},{exitCode:null},{timedOut:true},{cleanBefore:false},{cleanAfter:false},{outputPath:''}])assert.equal(validateEvidence({...evidence(),...change},expected).ok,false);assert.equal(validateEvidence(evidence(),{...expected,outputHashMatches:false}).ok,false);});
test('invalidates release approval when candidate changes',()=>{const w=work();w.candidates=[{repoId:'app',sha:other,artifactId:null}];w.approvals.push({...w.approvals[0],gate:3,candidates:[{repoId:'app',sha,artifactId:null}],environment:'production'});assert.equal(validateWorkRecord(w,registry).ok,false);});
test('requires one unique approval for every release repository',()=>{
  const r=structuredClone(registry);
  r.products[0].repositories.push({...structuredClone(r.products[0].repositories[0]),id:'backend',repository:'owner/backend'});
  const w=work();w.repoIds.push('backend');w.allowedPaths.backend=['src/'];
  w.candidates=[{repoId:'app',sha,artifactId:null},{repoId:'backend',sha:other,artifactId:'build-2'}];
  const approval={...w.approvals[0],gate:3,candidates:structuredClone(w.candidates),environment:'production'};
  w.approvals.push(approval);
  assert.equal(validateWorkRecord(w,r).ok,true);
  for(const candidates of [
    [w.candidates[0],w.candidates[0]],
    [w.candidates[0]],
    [w.candidates[0],{...w.candidates[1],sha}],
    [w.candidates[0],{...w.candidates[1],artifactId:null}]
  ]) {
    approval.candidates=candidates;
    assert.equal(validateWorkRecord(w,r).ok,false);
  }
  approval.candidates=structuredClone(w.candidates).reverse();
  assert.equal(validateWorkRecord(w,r).ok,true);
});
test('rejects paths escaping approval scope',()=>{for(const path of ['../policy','C:/outside','/outside','src/../../policy']){const w=work();w.allowedPaths.app=[path];assert.equal(validateWorkRecord(w,registry).ok,false);}});
test('rejects malformed registries and missing required verification',()=>{assert.equal(validateRegistry(null).ok,false);const c=structuredClone(registry);c.products[0].repositories.push(c.products[0].repositories[0]);assert.equal(validateRegistry(c).ok,false);const w=work();w.checks=[];assert.equal(validateReadiness(w,context(w)).ok,false);});

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const cliPath = fileURLToPath(new URL('./contracts.mjs',import.meta.url));
function designFixture({jobName='factory design job with spaces',metadata={},htmlBytes,scopeVariant='single'}={}) {
  const jobDirectory=mkdtempSync(join(tmpdir(),jobName+'-'));
  const workRecord=work();
  const designBytes=htmlBytes ?? Buffer.from('<!doctype html>\r\n<html lang="tr"><title>Görsel</title></html>\r\n','utf8');
  writeFileSync(join(jobDirectory,'design.html'),designBytes);
  const design={issue:structuredClone(workRecord.issue),packageVersion:workRecord.packageVersion,path:'design.html',sha256:digest(designBytes),...metadata};
  const fence='```factory-design\n'+JSON.stringify(design,null,2)+'\n```';
  const nested='````markdown\n'+fence+'\n````';
  const distinctDesign={...design,path:'other.html',sha256:'e'.repeat(64)};
  const fourBacktick='````factory-design\n'+JSON.stringify(distinctDesign,null,2)+'\n````';
  const scopeText=scopeVariant==='absent'?JSON.stringify(design,null,2)
    :scopeVariant==='duplicate'?fence+'\n\n'+fence
    :scopeVariant==='nested-only'?nested
    :scopeVariant==='quoted-example'?fence+'\n\n````markdown\n'+fence+'\n````'
    :scopeVariant==='mixed-fences'?fence+'\n\n'+fourBacktick
    :fence;
  const scopeBytes=Buffer.from(scopeText+'\n','utf8');
  workRecord.scopeHash=digest(scopeBytes);
  for (const approval of workRecord.approvals) approval.scopeHash=workRecord.scopeHash;
  const scopePath='scope.md';
  writeFileSync(join(jobDirectory,scopePath),scopeBytes);
  const ctx={...context(workRecord),jobDirectory,scopePath};
  const registryPath=join(jobDirectory,'registry.json');
  const workPath=join(jobDirectory,'work.json');
  const inputPath=join(jobDirectory,'design-ready.json');
  writeFileSync(registryPath,JSON.stringify(registry));
  writeFileSync(workPath,JSON.stringify(workRecord));
  const input={jobDirectory,scopePath,approvedScopeHash:workRecord.scopeHash};
  writeFileSync(inputPath,JSON.stringify(input));
  return {jobDirectory,workRecord,ctx,designBytes,scopeBytes,scopePath,inputPath,workPath,registryPath,input};
}
function runDesignCli(f) {
  return spawnSync(process.execPath,[cliPath,'--registry',f.registryPath,'--work',f.workPath,'--design-ready',f.inputPath],{encoding:'utf8'});
}
function captureFailure(failures,label,assertions) {
  try {assertions();} catch(error) {failures.push(label+': '+error.message);}
}
function removeFixture(f) {
  const root=resolve(tmpdir());
  const target=resolve(f.jobDirectory);
  assert.ok(target.startsWith(root+ (process.platform==='win32'?'\\':'/')),'fixture cleanup target must stay inside the OS temp directory');
  assert.ok(target.split(/[\\/]/).at(-1).startsWith('factory design job with spaces-'),'fixture cleanup target must have this test suite prefix');
  rmSync(target,{recursive:true,force:true});
}

test('AC-01 CLI accepts approved CRLF UTF-8 design bytes in a job directory with spaces',()=>{
  const f=designFixture();
  const failures=[];
  try {
    const run=runDesignCli(f);
    captureFailure(failures,'CLI valid artifact',()=>{assert.equal(run.status,0,run.stderr||run.stdout);assert.match(run.stdout,/verified/i);});
    captureFailure(failures,'readiness valid artifact',()=>assert.equal(validateReadiness(f.workRecord,f.ctx).ok,true));
  } finally {removeFixture(f);}
  assert.deepEqual(failures,[]);
});

test('AC-02 missing, changed-byte and non-regular designs are blocked by CLI and readiness',()=>{
  const scenarios=[
    {name:'missing HTML file',prepare:f=>rmSync(join(f.jobDirectory,'design.html')),diagnosis:/design\.html/i},
    {name:'changed raw bytes',prepare:f=>writeFileSync(join(f.jobDirectory,'design.html'),Buffer.from(f.designBytes.toString('utf8')+'changed')),diagnosis:/sha-?256|hash|digest/i},
    {name:'directory in place of HTML file',prepare:f=>{rmSync(join(f.jobDirectory,'design.html'));mkdirSync(join(f.jobDirectory,'design.html'));},diagnosis:/regular|file|design\.html/i}
  ];
  const failures=[];
  for(const scenario of scenarios) {
    const f=designFixture();
    try {
      scenario.prepare(f);
      const run=runDesignCli(f);
      captureFailure(failures,scenario.name+' CLI',()=>{assert.equal(run.status,1,run.stderr||run.stdout);assert.match(run.stderr,/BLOCKED/i);assert.match(run.stderr,scenario.diagnosis);});
      captureFailure(failures,scenario.name+' readiness',()=>assert.equal(validateReadiness(f.workRecord,f.ctx).ok,false));
    } finally {removeFixture(f);}
  }
  assert.deepEqual(failures,[]);
});

test('AC-03 CLI blocks wrong repository, Issue number and package version in the frozen design block',()=>{
  const failures=[];
  for (const metadata of [
    {issue:{repository:'other/factory',number:1}},
    {issue:{repository:'owner/factory',number:2}},
    {packageVersion:'2'}
  ]) {
    const f=designFixture({metadata});
    try {
      const run=runDesignCli(f);
      const title=JSON.stringify(metadata);
      captureFailure(failures,title+' CLI',()=>{assert.equal(run.status,1,run.stderr||run.stdout);assert.match(run.stderr,/BLOCKED/i);assert.match(run.stderr,/issue|version|identity/i);});
      captureFailure(failures,title+' readiness',()=>assert.equal(validateReadiness(f.workRecord,f.ctx).ok,false));
    } finally {removeFixture(f);}
  }
  assert.deepEqual(failures,[]);
});

test('AC-03 CLI blocks stale approved scope bytes and a design path outside the job directory',()=>{
  const failures=[];
  const stale=designFixture();
  try {
    writeFileSync(join(stale.jobDirectory,stale.scopePath),Buffer.concat([stale.scopeBytes,Buffer.from('changed\n')]));
    const run=runDesignCli(stale);
    captureFailure(failures,'stale scope CLI',()=>{assert.equal(run.status,1,run.stderr||run.stdout);assert.match(run.stderr,/BLOCKED/i);assert.match(run.stderr,/scope\.md|scope|hash|approval/i);});
    captureFailure(failures,'stale scope readiness',()=>assert.equal(validateReadiness(stale.workRecord,stale.ctx).ok,false));
  } finally {removeFixture(stale);}

  const missingScope=designFixture();
  try {
    rmSync(join(missingScope.jobDirectory,missingScope.scopePath));
    const run=runDesignCli(missingScope);
    captureFailure(failures,'missing scope CLI',()=>{assert.equal(run.status,1,run.stderr||run.stdout);assert.match(run.stderr,/BLOCKED/i);assert.match(run.stderr,/scope\.md|scope|reference/i);});
    captureFailure(failures,'missing scope readiness',()=>assert.equal(validateReadiness(missingScope.workRecord,missingScope.ctx).ok,false));
  } finally {removeFixture(missingScope);}

  const outside=designFixture({metadata:{path:'../outside.html'}});
  try {
    const run=runDesignCli(outside);
    captureFailure(failures,'outside path CLI',()=>{assert.equal(run.status,1,run.stderr||run.stdout);assert.match(run.stderr,/BLOCKED/i);assert.match(run.stderr,/outside|path|job directory/i);});
    captureFailure(failures,'outside path readiness',()=>assert.equal(validateReadiness(outside.workRecord,outside.ctx).ok,false));
  } finally {removeFixture(outside);}
  assert.deepEqual(failures,[]);
});

test('AC-03 requires exactly one factory-design JSON fence with matching scope approval',()=>{
  const failures=[];
  for(const scenario of [
    {scopeVariant:'absent',status:1,ready:false},
    {scopeVariant:'duplicate',status:1,ready:false},
    {scopeVariant:'nested-only',status:1,ready:false},
    {scopeVariant:'quoted-example',status:0,ready:true},
    {scopeVariant:'mixed-fences',status:1,ready:false}
  ]) {
    const f=designFixture({scopeVariant:scenario.scopeVariant});
    try {
      const run=runDesignCli(f);
      captureFailure(failures,scenario.scopeVariant+' fence CLI',()=>{
        assert.equal(run.status,scenario.status,run.stderr||run.stdout);
        if(scenario.status===1) {assert.match(run.stderr,/BLOCKED/i);assert.match(run.stderr,/factory-design|fence|scope/i);}
        else assert.match(run.stdout,/verified/i);
      });
      captureFailure(failures,scenario.scopeVariant+' fence readiness',()=>assert.equal(validateReadiness(f.workRecord,f.ctx).ok,scenario.ready));
    } finally {removeFixture(f);}
  }
  assert.deepEqual(failures,[]);
});

test('CLI preserves structural registry and work validation without design-ready',()=>{
  const f=designFixture();
  try {
    const registryRun=spawnSync(process.execPath,[cliPath,'--registry',f.registryPath],{encoding:'utf8'});
    assert.equal(registryRun.status,0,registryRun.stderr||registryRun.stdout);
    assert.match(registryRun.stdout,/registry valid/i);
    const workRun=spawnSync(process.execPath,[cliPath,'--registry',f.registryPath,'--work',f.workPath],{encoding:'utf8'});
    assert.equal(workRun.status,0,workRun.stderr||workRun.stdout);
    assert.match(workRun.stdout,/structurally valid/i);
  } finally {removeFixture(f);}
});
