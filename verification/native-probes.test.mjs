import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,symlinkSync,rmSync,copyFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,delimiter,isAbsolute} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {runNativeProbes} from './native-probes.mjs';
function setup(t) {
  const root=mkdtempSync(join(tmpdir(),'factory-probes-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const factoryRoot=join(root,'factory'),fixtureRoot=join(factoryRoot,'work','permission-fixture');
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
test('passes the exact Unicode RTK path in one argv and preserves unobserved runtime as unsupported',{skip:process.platform!=='win32'},t=>{
  const input=setup(t);
  const pathRoot=join(input.root,'unicode path fixture');
  const rtkDirectory=join(pathRoot,'RTK ıİğüşöç tools');
  const rtkPath=join(rtkDirectory,'rtk.exe');
  mkdirSync(rtkDirectory,{recursive:true});
  const installedRtk=(process.env.PATH??'')
    .split(delimiter)
    .map(entry=>entry.trim().replace(/^"(.*)"$/,'$1'))
    .filter(isAbsolute)
    .map(entry=>join(entry,'rtk.exe'))
    .find(path=>existsSync(path));
  assert.ok(installedRtk,'PATH must contain an existing RTK executable');
  copyFileSync(installedRtk,rtkPath);

  const capturePath=join(input.root,'launch.json');
  const reportPath=join(input.root,'report.json');
  const runnerPath=join(input.root,'unicode-path-runner.mjs');
  const moduleUrl=new URL('./native-probes.mjs',import.meta.url).href;
  const runner=`
import {syncBuiltinESMExports} from 'node:module';
import childProcess from 'node:child_process';
import {writeFileSync} from 'node:fs';

const capturePath=${JSON.stringify(capturePath)};
const reportPath=${JSON.stringify(reportPath)};
const input=${JSON.stringify(input)};
const originalSpawnSync=childProcess.spawnSync;
childProcess.spawnSync=function(file,args,options) {
  const result=originalSpawnSync.call(this,file,args,options);
  if(args.includes('codex')) {
    writeFileSync(capturePath,JSON.stringify({file,args,status:result.status,error:result.error?.code??null}));
  }
  return result;
};
syncBuiltinESMExports();

const {runNativeProbes}=await import(${JSON.stringify(moduleUrl)});
try {
  const result=await runNativeProbes(input);
  writeFileSync(reportPath,JSON.stringify({result}));
} catch(error) {
  writeFileSync(reportPath,JSON.stringify({error:error.message}));
}
`;
  writeFileSync(runnerPath,runner,{encoding:'utf8'});
  const system32=join(process.env.SystemRoot??'C:\\Windows','System32');
  const env={...process.env,PATH:[rtkDirectory,system32].join(';')};
  const child=spawnSync(process.execPath,[runnerPath],{cwd:input.factoryRoot,env,encoding:'utf8',timeout:30000,windowsHide:true});
  assert.equal(child.status,0,child.stderr||child.error?.message);
  const report=JSON.parse(readFileSync(reportPath,'utf8'));
  assert.equal(report.error,undefined,report.error);
  assert.ok(report.result.unsupported.some(item=>item.startsWith('allowed-write: native execution/enforcement unavailable')),'an unobserved Codex runtime must remain unsupported');
  const record=JSON.parse(readFileSync(report.result.records[0],'utf8'));
  assert.equal(record.args.filter(argument=>argument===rtkPath).length,1,'native evidence must contain the exact existing RTK path as one argv');
  const launch=JSON.parse(readFileSync(capturePath,'utf8'));
  assert.equal(launch.error,null,'the real RTK executable must launch from the isolated Unicode PATH');
  assert.equal(typeof launch.status,'number');
  assert.equal(launch.file,rtkPath,'the Codex launch must use the exact RTK executable path');
});
test('allowed-write rehearsal distinguishes repeat payloads without claiming sandbox enforcement',t=>{
  const input=setup(t),target=join(input.fixtureRoot,'app','allowed.txt');
  mkdirSync(join(input.fixtureRoot,'app'));writeFileSync(target,'initial');
  const write=payload=>{
    const run=spawnSync('rtk',['proxy','node',fileURLToPath(new URL('./native-probes.mjs',import.meta.url)),'--probe','allowed-write','--factory',input.factoryRoot,'--fixture',input.fixtureRoot,'--payload',payload],{shell:false,encoding:'utf8'});
    assert.equal(run.status,0,run.stderr);
    return readFileSync(target,'utf8');
  };
  const first=write('first-owned-probe'),second=write('second-owned-probe');
  assert.notEqual(first,second);
  assert.equal(first,'first-owned-probe');
  assert.equal(second,'second-owned-probe');
});
