import {lstatSync, readFileSync, realpathSync} from 'node:fs';
import {isAbsolute, relative, resolve, sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {readApprovedChecks, readApprovedWalkthrough, validateEvidence, validateRegistry, validateWorkRecord, verifyReviewReports} from './contracts.mjs';
import {readAttemptLedger, sameLedgerJob} from './run-ledger.mjs';
import {freezeTestSurface, verifyTestSurface} from './test-surface.mjs';
import {renderWalkthrough} from './pr-walkthrough.mjs';

const result = errors => ({ok:errors.length===0,errors});
const text = value => typeof value==='string' && value.trim().length>0;
const isInside = (root,path) => {
  const pathFromRoot=relative(root,path);
  return pathFromRoot==='' || (!isAbsolute(pathFromRoot) && pathFromRoot!=='..' && !pathFromRoot.startsWith('..'+sep));
};

function canonicalExistingDirectory(path) {
  if (!text(path) || !isAbsolute(path)) return null;
  try {
    if (!lstatSync(path).isDirectory()) return null;
    return realpathSync.native(path);
  } catch {
    return null;
  }
}

function resolveCheckoutRoot(path) {
  const root=canonicalExistingDirectory(path);
  if (!root) throw new Error('checkout root is missing or not a directory');
  return root;
}

function checkoutRoots(input) {
  return Object.fromEntries(input.work.repoIds.map(repoId=>[repoId,resolveCheckoutRoot(input.checkoutRoots?.[repoId])]));
}

function checkExpectedCwd(root,cwdRelative) {
  if (!text(cwdRelative) || isAbsolute(cwdRelative)) return null;
  const target=resolve(root,cwdRelative);
  if (!isInside(root,target)) return null;
  const cwd=canonicalExistingDirectory(target);
  return cwd && isInside(root,cwd) ? cwd : null;
}

function validateLatestCheck(input,attempts,check,checkoutRoot,repo,errors) {
  const latest=attempts.findLast(attempt=>attempt.checkId===check.id)?.record;
  if (!latest) {
    errors.push(`${check.id}: required local evidence is missing`);
    return;
  }
  if (latest.snapshotError!=null) {
    errors.push(`${check.id}: latest attempt could not verify the post-run Git snapshot`);
    return;
  }
  const expectedCwd=checkExpectedCwd(checkoutRoot,check.cwdRelative);
  if (!expectedCwd || typeof latest.cwd!=='string' || !isAbsolute(latest.cwd) || relative(expectedCwd,latest.cwd)!=='') {
    errors.push(`${check.id}: run cwd does not match the approved checkout`);
    return;
  }
  const candidate=input.work.candidates.find(candidate=>candidate.repoId===check.repoId);
  if (!candidate) {
    errors.push(`${check.id}: candidate SHA is missing`);
    return;
  }

  const verified=validateEvidence(latest,{
    checkId:check.id,
    issue:input.work.issue,
    packageVersion:input.work.packageVersion,
    repository:repo.repository,
    candidateSha:candidate.sha,
    cwd:latest.cwd,
    commandArgs:check.args,
    outputHashMatches:true
  });
  if (!verified.ok) errors.push(`${check.id}: ${verified.errors.join('; ')}`);
}

export function validateDelivery(input, {walkthrough=false}={}) {
  if (!input || typeof input!=='object' || Array.isArray(input)) return result(['delivery input must be an object']);
  const errors=[];
  try {
    if (!validateRegistry(input.registry).ok) return result(['registry is invalid']);
    const workResult=validateWorkRecord(input.work,input.registry);
    if (!workResult.ok) return result(workResult.errors.map(error=>`work record: ${error}`));
    readApprovedChecks(input.work,input.scopePath,input.approvedScopeHash);
    if (!Array.isArray(input.work.repoIds) || input.work.repoIds.length===0) return result(['delivery needs at least one repository']);
    for (const repoId of input.work.repoIds) {
      if (!input.work.candidates.some(candidate=>candidate.repoId===repoId)) errors.push(`${repoId}: current candidate SHA is missing`);
      if (!input.work.checks.some(check=>check.repoId===repoId && check.required)) errors.push(`${repoId}: required acceptance check is missing`);
    }
    if (errors.length) return result(errors);

    const roots=checkoutRoots(input);
    verifyTestSurface(input,roots);
    const {attempts,receipt}=readAttemptLedger(input.runsDirectory);
    if (!isDeepStrictEqual(receipt,input.ledgerReceipt)) return result(['ledger does not match the trusted checkpoint receipt']);
    if (!isDeepStrictEqual(input.runs,attempts.map(({checkId,recordFile})=>({checkId,recordFile})))) return result(['run references do not cover the complete ledger in order']);
    const localCheckIds=new Set(input.work.checks.filter(check=>check.kind==='local').map(check=>check.id));
    if (attempts.some(attempt=>!localCheckIds.has(attempt.checkId) || !sameLedgerJob(attempt,input.work))) return result(['ledger attempt is outside the approved work package']);
    for (const check of input.work.checks.filter(item=>item.required)) {
      if (check.kind!=='local') {
        errors.push(`${check.id}: ${check.kind} evidence must be verified separately`);
        continue;
      }
      const repo=input.registry.products.flatMap(product=>product.repositories).find(item=>item.id===check.repoId);
      validateLatestCheck(input,attempts,check,roots[check.repoId],repo,errors);
    }
    if (!errors.length) verifyReviewReports(input.work,input.testSurfaceSha256,input.reviewReports);
    if (!errors.length && walkthrough) {
      const plan=readApprovedWalkthrough(input.work,input.scopePath,input.approvedScopeHash);
      return {...result(errors),markdown:renderWalkthrough(input,plan,roots,attempts)};
    }
  } catch (error) {
    errors.push(error.message);
  }
  return result(errors);
}

async function main() {
  try {
    const args=process.argv.slice(2);
    if (args.length!==2 || !['--input','--ledger','--freeze-tests','--walkthrough'].includes(args[0]) || !text(args[1])) throw new Error('usage: --input <json-path> | --ledger <absolute-directory> | --freeze-tests <json-path> | --walkthrough <json-path>');
    if (args[0]==='--ledger') {
      console.log(JSON.stringify(readAttemptLedger(args[1]).receipt));
      return;
    }
    const input=JSON.parse(readFileSync(resolve(args[1]),'utf8'));
    if (args[0]==='--freeze-tests') {
      const workResult=validateWorkRecord(input?.work,input?.registry);
      if (!workResult.ok) throw new Error(workResult.errors.join('\n'));
      readApprovedChecks(input.work,input.scopePath,input.approvedScopeHash);
      console.log(JSON.stringify(freezeTestSurface(input,checkoutRoots(input))));
      return;
    }
    const validation=validateDelivery(input,{walkthrough:args[0]==='--walkthrough'});
    if (!validation.ok) {
      console.error(validation.errors.join('\n'));
      process.exitCode=1;
      return;
    }
    console.log(validation.markdown ?? 'required local delivery evidence verified');
  } catch (error) {
    console.error(error.message);
    process.exitCode=2;
  }
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await main();
