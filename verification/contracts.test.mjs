import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRegistry, validateWorkRecord, validateReadiness, validateEvidence } from './contracts.mjs';
const sha='a'.repeat(40), other='b'.repeat(40);
const issue={repository:'owner/factory',number:1};
const registry={schemaVersion:1,factory:{localPath:'C:/factory',repository:'owner/factory',remoteName:'origin',defaultBranch:'main',codexProjectId:null,projectUrl:null},products:[{id:'product',name:'Product',entry:'existing',repositories:[{id:'app',localPath:'C:/app',repository:'owner/app',remoteName:'main',defaultBranch:'main',stack:'flutter',verificationCommands:[{id:'test',cwdRelative:'.',args:['proxy','node','--test'],required:true,environmentNote:'Windows',status:'verified'}],releaseTrigger:'manual',access:'verified'}]},{id:'idea',name:'Idea',entry:'idea',briefRef:null,repositories:[]}]};
function work(){return {issue:structuredClone(issue),productId:'product',packageVersion:'1',scopeHash:'c'.repeat(64),stage:'ready',priority:1,repoIds:['app'],dependsOn:[],approvals:[{gate:2,issue:structuredClone(issue),packageVersion:'1',scopeHash:'c'.repeat(64),humanMessageRef:'codex:human-message:1',candidates:[],environment:null}],allowedPaths:{app:['src/','tests/']},checks:[{id:'test',repoId:'app',args:['proxy','node','--test'],cwdRelative:'.',acceptanceId:'AC1',kind:'local',required:true}],candidates:[],checkpoint:{completedStep:'design',nextStep:'begin',worktrees:[],taskRef:null,prRefs:[],repairCount:0,infraRetryCount:0,blocker:null,lastNotificationKey:null}};}
function context(w){return {registry,humanConfirmedApprovals:structuredClone(w.approvals),dependenciesComplete:true,planComplete:true,nativeControlsVerified:true,activePackages:[],requestedAction:'begin'};}
function evidence(){return {checkId:'test',issue,packageVersion:'1',repository:'owner/app',cwd:'C:/app',commandArgs:['proxy','node','--test'],startedAt:'2026-10-04T10:00:00Z',endedAt:'2026-10-04T10:01:00Z',beforeSha:sha,afterSha:sha,cleanBefore:true,cleanAfter:true,exitCode:0,timedOut:false,outputPath:'C:/runs/output.txt',outputSha256:'d'.repeat(64)};}
const expected={issue,packageVersion:'1',repository:'owner/app',candidateSha:sha,checkId:'test',cwd:'C:/app',commandArgs:['proxy','node','--test'],outputHashMatches:true};
test('preserves non-origin remote and idea without repository',()=>assert.equal(validateRegistry(registry).ok,true));
test('accepts a fully approved ready work package',()=>{const w=work(); assert.equal(validateWorkRecord(w,registry).ok,true);assert.equal(validateReadiness(w,context(w)).ok,true);});
test('rejects approval copied from issue text',()=>{const w=work(),c=context(w);c.humanConfirmedApprovals=[];assert.equal(validateReadiness(w,c).ok,false);});
test('rejects another issue or stale package approval',()=>{for(const change of [{issue:{repository:'other/factory',number:1}},{packageVersion:'0'},{scopeHash:'e'.repeat(64)}]){const w=work(),c=context(w);Object.assign(c.humanConfirmedApprovals[0],change);assert.equal(validateReadiness(w,c).ok,false);}});
test('blocks a second active package and unresolved dependency',()=>{const w=work();for(const change of [{activePackages:[{repository:'other/factory',number:1}]},{dependenciesComplete:false},{nativeControlsVerified:false},{planComplete:false}])assert.equal(validateReadiness(w,{...context(w),...change}).ok,false);});
test('persists repair and infrastructure bounds',()=>{const w=work();w.checkpoint.repairCount=2;w.checkpoint.infraRetryCount=1;assert.equal(validateReadiness(w,{...context(w),requestedAction:'repair'}).ok,false);assert.equal(validateReadiness(w,{...context(w),requestedAction:'infra-retry'}).ok,false);assert.equal(validateReadiness(w,context(w)).ok,true);w.checkpoint.repairCount=-1;assert.equal(validateWorkRecord(w,registry).ok,false);});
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
  for(const commandArgs of [sparseArgs,['node','--test'],['proxy','bad\0arg']])
    assert.equal(validateEvidence(evidence(),{...expected,commandArgs}).ok,false,'invalid expected commandArgs');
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
