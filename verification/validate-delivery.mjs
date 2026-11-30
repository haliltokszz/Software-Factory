import {createHash} from 'node:crypto';
import {lstatSync, readFileSync, realpathSync} from 'node:fs';
import {isAbsolute, join, relative, resolve, sep} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {pathToFileURL} from 'node:url';
import {validateEvidence, validateRegistry, validateWorkRecord} from './contracts.mjs';

const result = errors => ({ok:errors.length===0,errors});
const text = value => typeof value==='string' && value.trim().length>0;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const isInside = (root,path) => {
  const pathFromRoot=relative(root,path);
  return pathFromRoot==='' || (!isAbsolute(pathFromRoot) && pathFromRoot!=='..' && !pathFromRoot.startsWith('..'+sep));
};
const isHash = (value,length) => typeof value==='string' && new RegExp(`^[a-f0-9]{${length}}$`).test(value);

function canonicalExistingDirectory(path) {
  if (!text(path) || !isAbsolute(path)) return null;
  try {
    if (!lstatSync(path).isDirectory()) return null;
    return realpathSync(path);
  } catch {
    return null;
  }
}

function readRegularFile(path) {
  const details=lstatSync(path);
  if (!details.isFile() || details.isSymbolicLink()) throw new Error('evidence path is not a regular file');
  return readFileSync(path);
}

function scopeChecks(scopeBytes) {
  const scope=scopeBytes.toString('utf8');
  const blocks=[...scope.matchAll(/^```factory-checks\r?\n([\s\S]*?)\r?\n```\s*$/gm)];
  if (blocks.length!==1) return null;
  try {
    const checks=JSON.parse(blocks[0][1]);
    return Array.isArray(checks) ? checks : null;
  } catch {
    return null;
  }
}

function resolveCheckoutRoot(path) {
  const root=canonicalExistingDirectory(path);
  if (!root) throw new Error('checkout root is missing or not a directory');
  return root;
}

function checkExpectedCwd(root,cwdRelative) {
  if (!text(cwdRelative) || isAbsolute(cwdRelative)) return null;
  const target=resolve(root,cwdRelative);
  if (!isInside(root,target)) return null;
  const cwd=canonicalExistingDirectory(target);
  return cwd && isInside(root,cwd) ? cwd : null;
}

function validateRunDirectory(path) {
  const directory=canonicalExistingDirectory(path);
  if (!directory) throw new Error('runsDirectory is missing or not a directory');
  return directory;
}

function validateLedger(runs,checks) {
  if (!Array.isArray(runs)) return ['runs must be an ordered array'];
  const knownIds=new Set(checks.map(check=>check.id));
  const seenFiles=new Set();
  const errors=[];
  for (const [index,entry] of runs.entries()) {
    if (!entry || typeof entry!=='object' || Array.isArray(entry) || !knownIds.has(entry.checkId) || typeof entry.recordFile!=='string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.json$/.test(entry.recordFile) || seenFiles.has(entry.recordFile)) {
      errors.push(`invalid or ambiguous run reference at index ${index}`);
      continue;
    }
    seenFiles.add(entry.recordFile);
  }
  return errors;
}

function validateLatestCheck(input,runDirectory,check,checkoutRoot,repo,errors) {
  const latest=input.runs.filter(run=>run?.checkId===check.id).at(-1);
  if (!latest) {
    errors.push(`${check.id}: required local evidence is missing`);
    return;
  }

  const recordPath=join(runDirectory,latest.recordFile);
  const expectedOutputPath=join(runDirectory,latest.recordFile.slice(0,-5)+'.txt');
  let record,outputBytes;
  try {
    record=JSON.parse(readRegularFile(recordPath).toString('utf8'));
    outputBytes=readRegularFile(expectedOutputPath);
  } catch (error) {
    errors.push(`${check.id}: ${error.message}`);
    return;
  }

  const expectedCwd=checkExpectedCwd(checkoutRoot,check.cwdRelative);
  if (!expectedCwd) {
    errors.push(`${check.id}: approved cwd is missing or outside the checkout`);
    return;
  }
  const outputMatches=record.outputPath===expectedOutputPath && digest(outputBytes)===record.outputSha256;
  const candidate=input.work.candidates.find(candidate=>candidate.repoId===check.repoId);
  if (!candidate) {
    errors.push(`${check.id}: candidate SHA is missing`);
    return;
  }

  const verified=validateEvidence(record,{
    checkId:check.id,
    issue:input.work.issue,
    packageVersion:input.work.packageVersion,
    repository:repo.repository,
    candidateSha:candidate.sha,
    cwd:expectedCwd,
    commandArgs:check.args,
    outputHashMatches:outputMatches
  });
  if (!verified.ok) errors.push(`${check.id}: ${verified.errors.join('; ')}`);
}

export function validateDelivery(input) {
  if (!input || typeof input!=='object' || Array.isArray(input)) return result(['delivery input must be an object']);
  const errors=[];
  try {
    if (!validateRegistry(input.registry).ok) return result(['registry is invalid']);
    const workResult=validateWorkRecord(input.work,input.registry);
    if (!workResult.ok) return result(workResult.errors.map(error=>`work record: ${error}`));
    if (!isHash(input.approvedScopeHash,64) || input.work.scopeHash!==input.approvedScopeHash) return result(['approved scope hash does not match the work record']);

    const scopeBytes=readRegularFile(input.scopePath);
    if (digest(scopeBytes)!==input.approvedScopeHash) return result(['scope bytes do not match the approved hash']);
    const frozenChecks=scopeChecks(scopeBytes);
    if (!frozenChecks || !isDeepStrictEqual(frozenChecks,input.work.checks)) return result(['frozen factory-checks do not match the WorkRecord checks']);
    if (!Array.isArray(input.work.checks)) return result(['WorkRecord checks must be an array']);
    if (!Array.isArray(input.work.repoIds) || input.work.repoIds.length===0) return result(['delivery needs at least one repository']);
    for (const repoId of input.work.repoIds) {
      if (!input.work.candidates.some(candidate=>candidate.repoId===repoId)) errors.push(`${repoId}: current candidate SHA is missing`);
      if (!input.work.checks.some(check=>check.repoId===repoId && check.required)) errors.push(`${repoId}: required acceptance check is missing`);
    }
    if (errors.length) return result(errors);

    const ledgerErrors=validateLedger(input.runs,input.work.checks);
    if (ledgerErrors.length) return result(ledgerErrors);
    const runsDirectory=validateRunDirectory(input.runsDirectory);
    for (const check of input.work.checks.filter(item=>item.required)) {
      if (check.kind!=='local') {
        errors.push(`${check.id}: ${check.kind} evidence must be verified separately`);
        continue;
      }
      const repo=input.registry.products.flatMap(product=>product.repositories).find(item=>item.id===check.repoId);
      const rootPath=input.checkoutRoots?.[check.repoId];
      let checkoutRoot=null;
      try {
        checkoutRoot=resolveCheckoutRoot(rootPath);
      } catch (error) {
        errors.push(`${check.id}: ${error.message}`);
        continue;
      }
      validateLatestCheck(input,runsDirectory,check,checkoutRoot,repo,errors);
    }
  } catch (error) {
    errors.push(error.message);
  }
  return result(errors);
}

async function main() {
  try {
    const args=process.argv.slice(2);
    if (args.length!==2 || args[0]!=='--input' || !text(args[1])) throw new Error('usage: --input <json-path>');
    const input=JSON.parse(readFileSync(resolve(args[1]),'utf8'));
    const validation=validateDelivery(input);
    if (!validation.ok) {
      console.error(validation.errors.join('\n'));
      process.exitCode=1;
      return;
    }
    console.log('required local delivery evidence verified');
  } catch (error) {
    console.error(error.message);
    process.exitCode=2;
  }
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await main();
