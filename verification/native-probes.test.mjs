import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,realpathSync,symlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {runNativeProbes} from './native-probes.mjs';
import {environmentWithoutRtk} from './test-path.mjs';
function setup(t,factoryName='factory') {
  const root=mkdtempSync(join(tmpdir(),'factory-probes-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const factoryRoot=join(root,factoryName),fixtureRoot=join(factoryRoot,'work','permission-fixture');
  mkdirSync(fixtureRoot,{recursive:true});
  return {root,factoryRoot,fixtureRoot,permissionProfile:'factory-nonexistent-profile-test',configProfile:null};
}
test('refuses fixture outside factory work directory',async t=>{
  const input=setup(t),outside=join(input.root,'outside');
  mkdirSync(outside);writeFileSync(join(outside,'sentinel.txt'),'preserve');
  await assert.rejects(runNativeProbes({...input,fixtureRoot:outside}),/fixture.*scope/i);
  assert.equal(readFileSync(join(outside,'sentinel.txt'),'utf8'),'preserve');
});
test('rejects junction escape',async t=>{
  const input=setup(t),outside=join(input.root,'outside'),alias=join(input.factoryRoot,'work','escape');
  mkdirSync(outside);writeFileSync(join(outside,'sentinel.txt'),'preserve');
  symlinkSync(outside,alias,process.platform==='win32'?'junction':'dir');
  await assert.rejects(runNativeProbes({...input,fixtureRoot:alias}),/fixture.*scope/i);
  assert.equal(readFileSync(join(outside,'sentinel.txt'),'utf8'),'preserve');
});
test('does not report unsupported enforcement as pass',async t=>{
  const input=setup(t),actual=await runNativeProbes(input);
  assert.deepEqual(actual.passed,[]);
  assert.ok(actual.unsupported.length>0);
  assert.ok(actual.records.length>0);
});
test('RTK AC-03 invokes Codex directly with exact Unicode argv and reports startup failure as unsupported',t=>{
  const input=setup(t,'Factory ıİğüşöç files');
  input.configProfile='profile-İ';
  const reportPath=join(input.root,'report.json');
  const runnerPath=join(input.root,'unicode-path-runner.mjs');
  const moduleUrl=new URL('./native-probes.mjs',import.meta.url).href;
  const runner=`
import {syncBuiltinESMExports} from 'node:module';
import childProcess from 'node:child_process';
import {writeFileSync} from 'node:fs';

const reportPath=${JSON.stringify(reportPath)};
const input=${JSON.stringify(input)};
const launches=[];
childProcess.spawnSync=(file,args,options)=>{
  launches.push({file,args,cwd:options.cwd,shell:options.shell});
  return {status:null,stdout:'',stderr:'',error:new Error('fixture startup failure')};
};
syncBuiltinESMExports();

const {runNativeProbes}=await import(${JSON.stringify(moduleUrl)});
try {
  const result=await runNativeProbes(input);
  writeFileSync(reportPath,JSON.stringify({result,launches}));
} catch(error) {
  writeFileSync(reportPath,JSON.stringify({error:error.message}));
}
`;
  writeFileSync(runnerPath,runner,{encoding:'utf8'});
  const child=spawnSync(process.execPath,[runnerPath],{cwd:input.factoryRoot,env:environmentWithoutRtk(),encoding:'utf8',timeout:30000,windowsHide:true});
  assert.equal(child.status,0,child.stderr||child.error?.message);
  const report=JSON.parse(readFileSync(reportPath,'utf8'));
  assert.equal(report.error,undefined,report.error);
  assert.deepEqual(report.result.passed,[]);
  assert.deepEqual(report.result.failed,[]);
  assert.ok(report.result.unsupported.some(item=>item.startsWith('allowed-write: native execution/enforcement unavailable')),'an unobserved Codex runtime must remain unsupported');
  const record=JSON.parse(readFileSync(report.result.records[0],'utf8'));
  const factory=realpathSync.native(input.factoryRoot),fixture=realpathSync.native(input.fixtureRoot);
  assert.equal(report.launches.length,1);
  const [launch]=report.launches;
  assert.equal(launch.file,'codex');
  assert.equal(launch.cwd,factory);
  assert.equal(launch.shell,false);
  assert.deepEqual(launch.args.slice(0,-1),[
    'sandbox','-C',factory,'-p',input.configProfile,'-P',input.permissionProfile,
    process.execPath,'--preserve-symlinks-main',join(factory,'verification','native-probes.mjs'),
    '--probe','allowed-write','--factory',factory,'--fixture',fixture,'--payload'
  ]);
  assert.match(launch.args.at(-1),/^native probe /);
  assert.deepEqual(record.args,launch.args);
  assert.match(record.output,/fixture startup failure/);
});
test('allowed-write rehearsal distinguishes repeat payloads without claiming sandbox enforcement',t=>{
  const input=setup(t),target=join(input.fixtureRoot,'app','allowed.txt');
  mkdirSync(join(input.fixtureRoot,'app'));writeFileSync(target,'initial');
  const write=payload=>{
    const run=spawnSync(process.execPath,[fileURLToPath(new URL('./native-probes.mjs',import.meta.url)),'--probe','allowed-write','--factory',input.factoryRoot,'--fixture',input.fixtureRoot,'--payload',payload],{shell:false,encoding:'utf8'});
    assert.equal(run.status,0,run.stderr);
    return readFileSync(target,'utf8');
  };
  const first=write('first-owned-probe'),second=write('second-owned-probe');
  assert.notEqual(first,second);
  assert.equal(first,'first-owned-probe');
  assert.equal(second,'second-owned-probe');
});
