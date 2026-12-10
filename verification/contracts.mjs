import {createHash} from 'node:crypto';
import {lstatSync, readFileSync, realpathSync, statSync} from 'node:fs';
import {extname, isAbsolute, parse, relative, resolve, sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';

/** @typedef {{ok:boolean, errors:string[]}} Validation */
const stages = new Set(['intake','research','needs-investment','design','needs-design','ready','building','verifying','reviewing','needs-release','measuring','done','blocked','parked','stopped']);
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const text = x => typeof x === 'string' && x.trim().length > 0;
const nullableText = x => x === null || text(x);
const repoName = x => typeof x === 'string' && /^[\w.-]+\/[\w.-]+$/.test(x);
const hash = (x,n) => typeof x === 'string' && new RegExp('^[a-f0-9]{'+n+'}$').test(x);
const issueId = x => object(x) && repoName(x.repository) && Number.isInteger(x.number) && x.number > 0;
const sameIssue = (a,b) => issueId(a) && issueId(b) && a.repository === b.repository && a.number === b.number;
const strings = x => Array.isArray(x) && x.length > 0 && x.every(text);
const unique = x => new Set(x).size === x.length;
const relativePath = x => text(x) && !/^(?:[a-z]:|[\\/])|\0/i.test(x) && !x.split(/[\\/]/).includes('..') && !x.includes(':');
const argv = x => strings(x) && x[0] === 'proxy' && x.length > 1;
const result = errors => ({ok:errors.length === 0,errors});
const candidatesEqual = (a,b) => Array.isArray(a) && Array.isArray(b)
  && a.length === b.length && a.every(object) && b.every(object)
  && unique(a.map(x=>x.repoId)) && unique(b.map(x=>x.repoId))
  && a.every(x => b.some(y => x.repoId===y.repoId && x.sha===y.sha && x.artifactId===y.artifactId));

/** Onboarding is valid with null branch/project ids; it grants no Ready authority. */
export function validateRegistry(registry) {
  const errors=[];
  if (!object(registry)) return result(['registry must be an object']);
  if (registry.schemaVersion !== 1) errors.push('schemaVersion must be 1');
  const factory=registry.factory;
  if (!object(factory) || !text(factory.localPath) || !repoName(factory.repository) || !text(factory.remoteName) || !text(factory.defaultBranch) || !nullableText(factory.codexProjectId) || !nullableText(factory.projectUrl)) errors.push('factory registration is incomplete');
  if (!Array.isArray(registry.products)) return result([...errors,'products must be an array']);
  const productIds=[], repoIds=[];
  for (const product of registry.products) {
    if (!object(product) || !text(product.id) || !text(product.name) || !['existing','idea'].includes(product.entry) || !Array.isArray(product.repositories)) {errors.push('invalid product');continue;}
    productIds.push(product.id);
    if (product.entry==='existing' && product.repositories.length===0) errors.push('existing product needs a repository');
    if (product.entry==='idea' && !nullableText(product.briefRef)) errors.push('idea briefRef must be a reference or null');
    for (const repo of product.repositories) {
      if (!object(repo)) {errors.push('invalid repository');continue;}
      repoIds.push(repo.id);
      if (!text(repo.id) || !text(repo.localPath) || !repoName(repo.repository) || !text(repo.remoteName) || !nullableText(repo.defaultBranch) || !text(repo.stack) || !['unverified','verified','blocked'].includes(repo.access) || !['unknown','manual','main-push-deploy'].includes(repo.releaseTrigger)) errors.push('repository registration is incomplete');
      if (!Array.isArray(repo.verificationCommands)) {errors.push('verificationCommands must be an array');continue;}
      const ids=[];
      for (const check of repo.verificationCommands) {
        if (!object(check) || !text(check.id) || !relativePath(check.cwdRelative) || !argv(check.args) || typeof check.required!=='boolean' || !text(check.environmentNote) || !['unverified','verified','blocked'].includes(check.status)) errors.push('invalid verification command');
        ids.push(check?.id);
      }
      if (!unique(ids)) errors.push('duplicate verification command');
    }
  }
  if (!unique(productIds)) errors.push('duplicate product id');
  if (!unique(repoIds)) errors.push('duplicate repository id');
  return result(errors);
}

/** Structural integrity only. Human provenance is supplied independently to readiness. */
export function validateWorkRecord(record, registry) {
  const registryResult=validateRegistry(registry);
  if (!registryResult.ok) return registryResult;
  const errors=[];
  if (!object(record)) return result(['work record must be an object']);
  if (!issueId(record.issue) || !text(record.packageVersion) || !hash(record.scopeHash,64)) errors.push('invalid issue, package version or scope hash');
  if (!stages.has(record.stage) || ![0,1,2].includes(record.priority)) errors.push('invalid stage or priority');
  const product=registry.products.find(p=>p.id===record.productId);
  if (!product) errors.push('unregistered product');
  const repoIds=Array.isArray(record.repoIds)?record.repoIds:[];
  if (!Array.isArray(record.repoIds) || !unique(repoIds) || repoIds.some(id=>!product?.repositories.some(r=>r.id===id))) errors.push('invalid repository scope');
  if (!Array.isArray(record.dependsOn) || record.dependsOn.some(x=>!issueId(x))) errors.push('invalid dependency identity');
  if (!object(record.allowedPaths)) errors.push('allowedPaths must be an object');
  else {
    if (Object.keys(record.allowedPaths).some(id=>!repoIds.includes(id))) errors.push('path scope references another repository');
    for (const id of repoIds) if (!strings(record.allowedPaths[id]) || !record.allowedPaths[id].every(relativePath)) errors.push('invalid relative path scope');
  }
  if (!Array.isArray(record.checks)) errors.push('checks must be an array');
  else {
    const ids=[];
    for (const check of record.checks) {
      if (!object(check) || !text(check.id) || !repoIds.includes(check.repoId) || !argv(check.args) || !relativePath(check.cwdRelative) || !text(check.acceptanceId) || !['local','ci','manual'].includes(check.kind) || typeof check.required!=='boolean') errors.push('invalid package check');
      ids.push(check?.id);
    }
    if (!unique(ids)) errors.push('duplicate package check id');
  }
  const candidates=Array.isArray(record.candidates)?record.candidates:[];
  if (!Array.isArray(record.candidates)) errors.push('candidates must be an array');
  else {
    if (!unique(candidates.map(x=>x?.repoId))) errors.push('duplicate candidate repository');
    for (const c of candidates) if (!object(c) || !repoIds.includes(c.repoId) || !hash(c.sha,40) || !nullableText(c.artifactId)) errors.push('invalid candidate');
  }
  if (!Array.isArray(record.approvals)) errors.push('approvals must be an array');
  else for (const a of record.approvals) {
    if (!object(a) || ![1,2,3].includes(a.gate) || !sameIssue(a.issue,record.issue) || a.packageVersion!==record.packageVersion || a.scopeHash!==record.scopeHash || !text(a.humanMessageRef) || !Array.isArray(a.candidates)) {errors.push('stale or invalid approval');continue;}
    if (a.gate===3) {
      if (!text(a.environment) || !candidatesEqual(a.candidates,candidates) || candidates.length!==repoIds.length || candidates.length===0) errors.push('release approval does not match all current candidates');
    } else if (a.candidates.length!==0 || a.environment!==null) errors.push('gate 1/2 cannot approve release candidates');
  }
  const cp=record.checkpoint;
  if (!object(cp)) errors.push('checkpoint must be an object');
  else {
    for (const field of ['completedStep','nextStep','taskRef','blocker','lastNotificationKey']) if (!nullableText(cp[field])) errors.push('invalid checkpoint '+field);
    if (!Array.isArray(cp.prRefs) || cp.prRefs.some(x=>!text(x)) || !Array.isArray(cp.worktrees)) errors.push('invalid checkpoint references');
    else for (const wt of cp.worktrees) if (!object(wt) || !repoIds.includes(wt.repoId) || !text(wt.path) || !text(wt.branch) || !hash(wt.headSha,40)) errors.push('invalid worktree checkpoint');
    if (!Number.isInteger(cp.repairCount) || cp.repairCount<0 || cp.repairCount>2 || !Number.isInteger(cp.infraRetryCount) || cp.infraRetryCount<0 || cp.infraRetryCount>1) errors.push('invalid persistent attempt counters');
    if (record.stage==='blocked' && !text(cp.blocker)) errors.push('blocked stage requires a concrete blocker');
  }
  return result(errors);
}

function readJobFile(jobDirectory, path, label) {
  if (!relativePath(path)) throw new Error(`${label} path must be relative to the job directory`);
  let canonicalPath;
  try {
    canonicalPath=realpathSync.native(resolve(jobDirectory,...path.split(/[\\/]/)));
  } catch {
    throw new Error(`${label} file is missing or unreadable: ${path}`);
  }
  const withinJob=relative(jobDirectory,canonicalPath);
  if (!withinJob || !relativePath(withinJob)) throw new Error(`${label} path must resolve inside the job directory: ${path}`);
  if (!statSync(canonicalPath).isFile()) throw new Error(`${label} must be a regular file: ${path}`);
  return readFileSync(canonicalPath);
}

function readScopeFence(scopeText, name) {
  const invalidFence=`scope must contain exactly one complete top-level ${name} JSON fence`;
  let open, body;
  for (const line of scopeText.split(/\r\n|\n|\r/)) {
    const fence=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (open) {
      if (fence && fence[1][0]===open.marker[0] && fence[1].length>=open.marker.length && /^[ \t]*$/.test(fence[2])) {
        if (open.lines) body=open.lines.join('\n');
        open=undefined;
      } else {
        open.lines?.push(line);
      }
      continue;
    }
    if (!fence || (fence[1][0]==='`' && fence[2].includes('`'))) continue;
    const isTarget=fence[2].trim()===name;
    if (isTarget && body!==undefined) throw new Error(invalidFence);
    open={marker:fence[1],lines:isTarget ? [] : undefined};
  }
  if (body===undefined) throw new Error(invalidFence);
  return body;
}

function readApprovedScope(work, scopePath, approvedScopeHash) {
  if (!hash(approvedScopeHash,64) || work.scopeHash!==approvedScopeHash) throw new Error('approved scope hash does not match the work record');
  if (!lstatSync(scopePath).isFile()) throw new Error('scope path is not a regular file');
  const scope=readFileSync(scopePath);
  if (createHash('sha256').update(scope).digest('hex')!==approvedScopeHash) throw new Error('scope bytes do not match the approved hash');
  return scope.toString('utf8');
}

export function readApprovedChecks(work, scopePath, approvedScopeHash) {
  const fence=readScopeFence(readApprovedScope(work,scopePath,approvedScopeHash),'factory-checks');
  let checks;
  try {
    checks=JSON.parse(fence);
  } catch {
    throw new Error('factory-checks fence contains invalid JSON');
  }
  if (!Array.isArray(checks) || !isDeepStrictEqual(checks,work.checks)) throw new Error('frozen factory-checks do not match the WorkRecord checks');
  return checks;
}

export function readApprovedWalkthrough(work, scopePath, approvedScopeHash) {
  const fence=readScopeFence(readApprovedScope(work,scopePath,approvedScopeHash),'factory-walkthrough');
  try {
    return JSON.parse(fence);
  } catch {
    throw new Error('factory-walkthrough fence contains invalid JSON');
  }
}

/** Check report bytes against references independently recorded by the coordinator. */
export function verifyReviewReports(work, testSurfaceSha256, references) {
  const axes=['spec','coding'];
  if (!object(references) || Object.keys(references).length!==axes.length || !axes.every(axis=>Object.hasOwn(references,axis))) {
    throw new Error('separate Spec and Coding review report references are required');
  }
  for (const axis of axes) {
    const reference=references[axis];
    if (!object(reference) || !text(reference.path) || !isAbsolute(reference.path) || !hash(reference.sha256,64)) {
      throw new Error(`${axis} review requires an absolute report path and trusted SHA-256`);
    }
    if (!lstatSync(reference.path,{throwIfNoEntry:false})?.isFile()) throw new Error(`${axis} review report must be a regular file`);
    const bytes=readFileSync(reference.path);
    if (createHash('sha256').update(bytes).digest('hex')!==reference.sha256) {
      throw new Error(`${axis} review report bytes do not match the checkpoint SHA-256`);
    }
    let report;
    try {
      report=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    } catch {
      throw new Error(`${axis} review report must contain valid UTF-8 JSON`);
    }
    if (!object(report) || report.axis!==axis || report.decision!=='pass') throw new Error(`${axis} review pass decision is missing`);
    if (!sameIssue(report.issue,work.issue) || report.packageVersion!==work.packageVersion || report.scopeHash!==work.scopeHash) {
      throw new Error(`${axis} review does not match the approved work package`);
    }
    if (report.testSurfaceSha256!==testSurfaceSha256) throw new Error(`${axis} review does not match the frozen QA manifest`);
    if (!candidatesEqual(report.candidates,work.candidates)) throw new Error(`${axis} review does not match the current candidate set`);
  }
}

function validateDesign(record, input) {
  try {
    if (!object(input)) throw new Error('design verification input must be an object');
    const {jobDirectory, scopePath, approvedScopeHash}=input;
    if (!hash(approvedScopeHash,64) || approvedScopeHash!==record.scopeHash) throw new Error('approved scope SHA-256 must match the work record');
    if (!text(jobDirectory) || !isAbsolute(jobDirectory) || (sep==='\\' && /^[\\/]$/.test(parse(jobDirectory).root))) throw new Error('jobDirectory must be an absolute path');
    const canonicalJob=realpathSync.native(jobDirectory);
    if (!statSync(canonicalJob).isDirectory()) throw new Error('jobDirectory must be a directory');
    const scope=readJobFile(canonicalJob,scopePath,'scope');
    if (createHash('sha256').update(scope).digest('hex')!==approvedScopeHash) throw new Error('scope SHA-256 does not match the approved bytes');

    const fence=readScopeFence(scope.toString('utf8'),'factory-design');
    let design;
    try {
      design=JSON.parse(fence);
    } catch {
      throw new Error('factory-design fence contains invalid JSON');
    }
    if (!object(design) || !sameIssue(design.issue,record.issue) || design.packageVersion!==record.packageVersion) throw new Error('factory-design Issue or package version mismatch');
    if (!relativePath(design.path) || extname(design.path)!=='.html') throw new Error('factory-design path must be a job-relative .html file');
    if (!hash(design.sha256,64)) throw new Error('factory-design SHA-256 must be 64 lowercase hex digits');
    const bytes=readJobFile(canonicalJob,design.path,'design');
    if (createHash('sha256').update(bytes).digest('hex')!==design.sha256) throw new Error('design SHA-256 does not match the approved bytes');
    return result([]);
  } catch (error) {
    return result([`design verification blocked: ${error.message}`]);
  }
}

/** Context comes from current native human messages and runtime observations, never Issue JSON. */
export function validateReadiness(record, context) {
  if (!object(context)) return result(['readiness context missing']);
  const structural=validateWorkRecord(record,context.registry);
  if (!structural.ok) return structural;
  const errors=[];
  if (!['ready','building','verifying','reviewing'].includes(record.stage)) errors.push('work is not in an executable stage');
  const approvals=Array.isArray(context.humanConfirmedApprovals)?context.humanConfirmedApprovals:[];
  const approved=approvals.find(h=>object(h) && h.gate===2 && h.environment===null && record.approvals.some(a=>a.gate===2 && sameIssue(h.issue,a.issue) && h.packageVersion===a.packageVersion && h.scopeHash===a.scopeHash && h.humanMessageRef===a.humanMessageRef && candidatesEqual(h.candidates,a.candidates)));
  if (!approved) errors.push('matching direct human gate 2 approval missing');
  else errors.push(...validateDesign(record,{jobDirectory:context.jobDirectory,scopePath:context.scopePath,approvedScopeHash:approved.scopeHash}).errors);
  for (const field of ['dependenciesComplete','planComplete','nativeControlsVerified']) if (context[field]!==true) errors.push(field+' is not verified');
  if (!Array.isArray(context.activePackages) || context.activePackages.some(x=>!sameIssue(x,record.issue)) || context.activePackages.length>1) errors.push('another package is active or WIP is unknown');
  if (!['begin','repair','infra-retry'].includes(context.requestedAction)) errors.push('invalid requested action');
  if (context.requestedAction==='repair' && record.checkpoint.repairCount>=2) errors.push('repair budget exhausted');
  if (context.requestedAction==='infra-retry' && record.checkpoint.infraRetryCount>=1) errors.push('infrastructure retry budget exhausted');
  const repos=context.registry.products.find(p=>p.id===record.productId).repositories;
  if (record.repoIds.length===0) errors.push('development needs a repository');
  for (const id of record.repoIds) {
    const repo=repos.find(r=>r.id===id);
    if (repo.access!=='verified' || !text(repo.defaultBranch)) errors.push(id+' onboarding incomplete');
    const required=record.checks.filter(c=>c.repoId===id && c.required);
    if (!required.length) errors.push(id+' needs a required check');
    for (const check of required.filter(c=>c.kind==='local')) if (!repo.verificationCommands.some(c=>c.id===check.id && c.status==='verified' && c.cwdRelative===check.cwdRelative && JSON.stringify(c.args)===JSON.stringify(check.args))) errors.push(id+' verification command is not verified');
  }
  return result(errors);
}

/** Pure comparison; callers verify output bytes/hash from disk, never from Issue text. */
export function validateEvidence(record, expected) {
  if (!object(record) || !object(expected)) return result(['evidence and expectation are required']);
  const errors=[];
  if (!text(expected.checkId) || record.checkId!==expected.checkId || !sameIssue(record.issue,expected.issue) || !text(record.packageVersion) || record.packageVersion!==expected.packageVersion || !repoName(record.repository) || record.repository!==expected.repository) errors.push('evidence identity mismatch');
  if (!hash(expected.candidateSha,40) || record.beforeSha!==expected.candidateSha || record.afterSha!==expected.candidateSha) errors.push('evidence is not for the current candidate');
  if (record.exitCode!==0 || record.timedOut!==false || record.cleanBefore!==true || record.cleanAfter!==true) errors.push('check failed, timed out or checkout was dirty');
  const expectedArgs=expected.commandArgs;
  const denseExpectedArgs=Array.isArray(expectedArgs) && Object.keys(expectedArgs).length===expectedArgs.length;
  const validExpectedArgs=denseExpectedArgs && expectedArgs.length>1 && expectedArgs.every((arg,index)=>Object.hasOwn(expectedArgs,index) && typeof arg==='string' && !arg.includes('\0')) && expectedArgs[0]==='proxy';
  const matchingArgs=validExpectedArgs && Array.isArray(record.commandArgs) && record.commandArgs.length===expectedArgs.length && Object.keys(record.commandArgs).length===record.commandArgs.length && record.commandArgs.every((arg,index)=>Object.hasOwn(record.commandArgs,index) && arg===expectedArgs[index]);
  if (!text(expected.cwd) || record.cwd!==expected.cwd || !validExpectedArgs || !matchingArgs || !text(record.outputPath) || !hash(record.outputSha256,64) || expected.outputHashMatches!==true) errors.push('real output or command evidence missing');
  const start=Date.parse(record.startedAt),end=Date.parse(record.endedAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end<start) errors.push('invalid check timestamps');
  return result(errors);
}

function main() {
  try {
    const args=process.argv.slice(2);
    const checkDesign=args.length===6;
    if (args[0]!=='--registry' || !args[1] || ![2,4,6].includes(args.length) || (args.length>2 && args[2]!=='--work') || (checkDesign && (args[4]!=='--design-ready' || !args[5]))) throw new Error('usage: --registry <json> [--work <json> [--design-ready <input.json>]]');
    const registry=JSON.parse(readFileSync(args[1],'utf8'));
    const work=args.length>2 ? JSON.parse(readFileSync(args[3],'utf8')) : undefined;
    let validation=args.length>2 ? validateWorkRecord(work,registry) : validateRegistry(registry);
    if (validation.ok && checkDesign) validation=validateDesign(work,JSON.parse(readFileSync(args[5],'utf8')));
    if (!validation.ok) {console.error((checkDesign?'BLOCKED: ':'')+validation.errors.join('\n'));process.exitCode=1;return;}
    if (checkDesign) console.log('design binding verified; no execution authority granted');
    else console.log(args.length===4?'work structurally valid; no execution authority granted':'registry valid');
  } catch (error) {console.error(error.message);process.exitCode=2;}
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) main();
