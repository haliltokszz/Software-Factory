import {spawn,spawnSync} from 'node:child_process';
import {mkdirSync,openSync,closeSync,appendFileSync,readFileSync,writeFileSync,realpathSync} from 'node:fs';
import {basename,resolve,join,isAbsolute,relative,sep} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {readApprovedChecks,validateWorkRecord} from './contracts.mjs';
import {attemptFile,readAttemptLedger,sameLedgerJob} from './run-ledger.mjs';

function git(cwd,args) {
  const run=spawnSync('git',args,{cwd,encoding:'utf8',shell:false,windowsHide:true});
  if (run.error || run.status!==0) throw new Error('Git snapshot failed: '+(run.error?.message ?? run.stderr));
  return run.stdout.replace(/\r?\n$/,'');
}

const canonical = path => realpathSync.native(path);
const gitRoot = cwd => canonical(git(cwd,['rev-parse','--show-toplevel']));
const gitCommon = cwd => canonical(git(cwd,['rev-parse','--path-format=absolute','--git-common-dir']));
const isClean = cwd => !git(cwd,['-c','core.fsmonitor=false','status','--porcelain=v1','--untracked-files=all','--ignore-submodules=none']);
const inside = (root,path) => {
  const fromRoot=relative(root,path);
  return !isAbsolute(fromRoot) && fromRoot!=='..' && !fromRoot.startsWith('..'+sep);
};

function prepareCheck(input) {
  if (!input || ![input.cwd,input.outputDirectory,input.scopePath].every(path=>typeof path==='string' && isAbsolute(path))) throw new Error('missing absolute cwd, output directory or approved scope path');
  const {registry,work}=input;
  const validation=validateWorkRecord(work,registry);
  if (!validation.ok) throw new Error(validation.errors.join('\n'));
  const checks=readApprovedChecks(work,input.scopePath,input.approvedScopeHash);
  const check=checks.find(check=>check.id===input.checkId && check.kind==='local');
  if (!check || !isDeepStrictEqual(input.args,check.args) || check.args.some(arg=>arg.includes('\0'))) throw new Error('invalid check ID or argv for the approved local check');
  const repo=registry.products.find(product=>product.id===work.productId).repositories.find(repo=>repo.id===check.repoId);
  if (input.issue?.repository!==work.issue.repository || input.issue?.number!==work.issue.number || input.packageVersion!==work.packageVersion || input.repository!==repo.repository) throw new Error('request does not match the approved Issue, package version and repository');

  const worktrees=work.checkpoint.worktrees.filter(tree=>tree.repoId===repo.id);
  const binding=worktrees[0];
  const candidate=work.candidates.find(candidate=>candidate.repoId===repo.id);
  if (worktrees.length!==1 || !candidate || binding.headSha!==candidate.sha || !isAbsolute(binding.path) || !isAbsolute(repo.localPath)) throw new Error('approved worktree or candidate binding is missing or ambiguous');
  if (['GIT_DIR','GIT_COMMON_DIR','GIT_WORK_TREE','GIT_INDEX_FILE','GIT_OBJECT_DIRECTORY','GIT_NAMESPACE'].some(key=>process.env[key])) throw new Error('Git environment overrides the checkout or index');
  const root=canonical(binding.path);
  const cwd=canonical(input.cwd);
  if (relative(resolve(binding.path),root)!=='' || !inside(root,cwd) || cwd!==canonical(resolve(root,check.cwdRelative)) || gitRoot(cwd)!==root) throw new Error('actual worktree or cwd differs from the approved checkout');
  const repoRoot=canonical(repo.localPath);
  if (gitRoot(repoRoot)!==repoRoot || gitCommon(cwd)!==gitCommon(repoRoot)) throw new Error('worktree is not linked to the registered repository');
  const remote=git(cwd,['remote','get-url','--all','--',repo.remoteName]);
  const remoteRepo=/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/i.exec(remote)?.[1];
  if (remoteRepo?.toLowerCase()!==repo.repository.toLowerCase()) throw new Error('Git remote does not match the registered repository');
  if (git(cwd,['symbolic-ref','--quiet','HEAD'])!==`refs/heads/${binding.branch}`) throw new Error('current branch differs from the approved branch');
  const beforeSha=git(cwd,['rev-parse','HEAD']);
  if (beforeSha!==binding.headSha) throw new Error('current HEAD differs from the approved candidate');
  if (!isClean(cwd)) throw new Error('worktree is dirty');

  const timeoutMs=input.timeoutMs ?? 600000;
  if (!Number.isInteger(timeoutMs) || timeoutMs<1) throw new Error('invalid timeoutMs');
  mkdirSync(input.outputDirectory,{recursive:true});
  const ledger=readAttemptLedger(input.outputDirectory);
  if (ledger.attempts.some(attempt=>!sameLedgerJob(attempt,work))) throw new Error('runsDirectory contains attempts from another work package');
  const sequence=ledger.receipt.count+1;
  const id=randomUUID();
  const startPath=join(ledger.directory,attemptFile(sequence));
  const recordPath=join(ledger.directory,id+'.json');
  const outputPath=join(ledger.directory,id+'.txt');
  for (const path of [startPath,recordPath,outputPath]) {
    if (inside(root,path)) git(root,['check-ignore','--',relative(root,path)]);
  }
  const identity={sequence,checkId:check.id,issue:work.issue,packageVersion:work.packageVersion,scopeHash:work.scopeHash,beforeSha};
  writeFileSync(startPath,JSON.stringify({...identity,recordFile:basename(recordPath)})+'\n',{flag:'wx',flush:true});
  return {cwd,args:check.args,identity,timeoutMs,recordPath,outputPath,fd:openSync(outputPath,'wx')};
}

/** Records one already-authorized command. Does not select jobs or grant permissions. */
export async function recordCheck(input) {
  let prepared;
  try {
    prepared=prepareCheck(input);
  } catch (error) {
    throw new Error(`BLOCKED: ${error.message}`);
  }
  const {cwd,args,identity,timeoutMs,recordPath,outputPath,fd}=prepared;
  // Legacy approvals bind RTK explicitly. A missing RTK produces a failed attempt.
  const [command,...commandArgs]=args[0]==='proxy' ? ['rtk',...args] : args;
  const startedAt=new Date().toISOString();
  let timedOut=false;
  const exitCode=await new Promise(resolveExit=>{
    const child=spawn(command,commandArgs,{cwd,shell:false,stdio:['ignore',fd,fd],windowsHide:true});
    let error=null;
    const timer=setTimeout(()=>{
      timedOut=true;
      if (process.platform==='win32' && child.pid) {
        const killed=spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{shell:false,encoding:'utf8',windowsHide:true});
        if (killed.status!==0) child.kill();
      } else child.kill('SIGKILL');
    },timeoutMs);
    child.once('error',value=>{error=value;});
    child.once('close',code=>{clearTimeout(timer);closeSync(fd);if(error) appendFileSync(outputPath,'\n'+error.message+'\n');resolveExit(code);});
  });
  const endedAt=new Date().toISOString();
  let afterSha=null,cleanAfter=null,snapshotError=null;
  try {
    const sha=git(cwd,['rev-parse','HEAD']);
    cleanAfter=isClean(cwd);
    afterSha=sha;
  } catch (error) {
    snapshotError=error.message;
  }
  const record={...identity,repository:input.repository,cwd,commandArgs:[...args],startedAt,endedAt,afterSha,cleanBefore:true,cleanAfter,snapshotError,exitCode,timedOut,outputPath,outputSha256:createHash('sha256').update(readFileSync(outputPath)).digest('hex')};
  writeFileSync(recordPath,JSON.stringify(record,null,2)+'\n',{flag:'wx',flush:true});
  return record;
}

async function main() {
  try {
    if (process.argv.length!==4 || process.argv[2]!=='--input') throw new Error('usage: --input <json>');
    const input=JSON.parse(readFileSync(process.argv[3],'utf8'));
    const record=await recordCheck(input);
    const recordPath=record.outputPath.replace(/\.txt$/,'.json');
    console.log(recordPath);
    process.exitCode=record.exitCode===0 && !record.timedOut && record.snapshotError===null ? 0 : 1;
  } catch (error) {console.error(error.message);process.exitCode=2;}
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await main();
