import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, realpathSync} from 'node:fs';
import {basename, relative} from 'node:path';
import {isDeepStrictEqual} from 'node:util';

const object = value => value!==null && typeof value==='object' && !Array.isArray(value);
const sha = value => typeof value==='string' && /^[a-f0-9]{40}$/.test(value);
const safePath = value => typeof value==='string' && !value.split('/').some(part=>!part || part==='.' || part==='..' || /[\\:\0\r\n]/.test(part));

function git(root, ...args) {
  const run=spawnSync('rtk',['proxy','git','--no-replace-objects','--literal-pathspecs',...args],{cwd:root,encoding:'utf8',shell:false,windowsHide:true});
  if (run.error || run.status!==0) throw new Error('walkthrough Git check failed: '+(run.error?.message ?? run.stderr.trim()));
  return run.stdout;
}

function verifyCheckout(root, base, candidate) {
  const topLevel=git(root,'rev-parse','--show-toplevel').replace(/\r?\n$/,'');
  if (relative(root,realpathSync.native(topLevel))!=='') {
    throw new Error('walkthrough checkout is not the Git root');
  }
  if (git(root,'rev-parse','--verify','HEAD').trim()!==candidate) throw new Error('walkthrough checkout HEAD is not the current candidate');
  if (git(root,'merge-base',base,candidate).trim()!==base) throw new Error('walkthrough base is not an ancestor of the current candidate');
}

function readChangedLine(root, base, candidate, row) {
  const range=[base,candidate,'--',row.path];
  const flags=['--no-ext-diff','--no-textconv','--no-renames','--no-color','--no-relative','--submodule=short'];
  const files=git(root,'diff',...flags,'--raw','-z',...range).split('\0');
  const modes=/^:(\d{6}) (\d{6}) /.exec(files[0]);
  if (files.length!==3 || files[1]!==row.path || !modes) {
    throw new Error(`${row.acceptanceId}: walkthrough path is not an exact changed Git file`);
  }
  if (modes.slice(1).includes('160000')) throw new Error(`${row.acceptanceId}: a submodule pointer is not a source diff line`);
  const patch=git(root,'diff',...flags,'--unified=0','--output-indicator-new=+','--output-indicator-old=-','--output-indicator-context= ',...range);
  let oldLine, newLine;
  for (const text of patch.split(/\r?\n/)) {
    const hunk=/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(text);
    if (hunk) {
      oldLine=Number(hunk[1]);
      newLine=Number(hunk[2]);
    } else if (oldLine!==undefined) {
      if (text.startsWith('+')) {
        if (row.side==='new' && row.line===newLine) return text;
        newLine++;
      } else if (text.startsWith('-')) {
        if (row.side==='old' && row.line===oldLine) return text;
        oldLine++;
      } else if (text.startsWith(' ')) {
        oldLine++;
        newLine++;
      }
    }
  }
  throw new Error(`${row.acceptanceId}: walkthrough anchor is not an added or removed diff line`);
}

function readTestLine(attempts, check, anchor, row) {
  const latest=attempts.findLast(attempt=>attempt.checkId===check.id);
  if (!latest || latest.recordFile!==row.recordFile) throw new Error(`${row.acceptanceId}: walkthrough must reference the latest verified test run`);
  const bytes=readFileSync(latest.record.outputPath);
  if (createHash('sha256').update(bytes).digest('hex')!==latest.record.outputSha256) {
    throw new Error(`${row.acceptanceId}: walkthrough test output changed during verification`);
  }
  const lines=bytes.toString('utf8').split(/\r?\n/);
  const line=lines.indexOf(anchor.passLine);
  if (line===-1 || line!==lines.lastIndexOf(anchor.passLine)) {
    throw new Error(`${row.acceptanceId}: walkthrough needs one exact approved passing test line`);
  }
  return `${anchor.passLine} (${basename(latest.record.outputPath)}:${line+1})`;
}

const entities={'&':'&amp;','<':'&lt;','>':'&gt;','|':'&#124;','`':'&#96;'};
const code = value => `<code>${value.replace(/[&<>|`]/g,character=>entities[character])}</code>`;

export function renderWalkthrough(input, plan, roots, attempts) {
  const required=input.work.checks.filter(check=>check.required && check.kind==='local');
  if (!object(plan) || !object(plan.baseShas) || !Array.isArray(plan.acceptance) ||
      !isDeepStrictEqual(Object.keys(plan.baseShas).sort(),[...input.work.repoIds].sort()) || !Object.values(plan.baseShas).every(sha) ||
      !plan.acceptance.every(item=>object(item) && typeof item.acceptanceId==='string' && item.acceptanceId.trim())) {
    throw new Error('approved walkthrough must bind every acceptance ID and repository base');
  }
  const expected=plan.acceptance.map(item=>item.acceptanceId).sort();
  if (new Set(expected).size!==expected.length || required.some(check=>!expected.includes(check.acceptanceId))) {
    throw new Error('approved walkthrough acceptance inventory is incomplete or ambiguous');
  }
  const rows=input.walkthrough?.rows;
  if (!Array.isArray(rows) || !isDeepStrictEqual(rows.map(row=>row?.acceptanceId).sort(),expected)) {
    throw new Error('walkthrough needs exactly one row per approved acceptance ID');
  }
  if (['GIT_DIR','GIT_COMMON_DIR','GIT_WORK_TREE','GIT_INDEX_FILE','GIT_OBJECT_DIRECTORY','GIT_NAMESPACE'].some(key=>process.env[key])) {
    throw new Error('Git environment overrides the walkthrough checkout');
  }

  const verified=new Set();
  const linked=plan.acceptance.map(anchor=>{
    const check=required.find(item=>item.id===anchor.checkId);
    if (!check || typeof anchor.passLine!=='string' || !anchor.passLine.trim() || /[\r\n\0]|#\s*(?:SKIP|TODO)\b/i.test(anchor.passLine)) {
      throw new Error(`${anchor.acceptanceId}: approved walkthrough check or passing test line is invalid`);
    }
    const row=rows.find(item=>item.acceptanceId===anchor.acceptanceId);
    if (!safePath(row.path) || !Number.isSafeInteger(row.line) || row.line<1 || !['old','new'].includes(row.side)) {
      throw new Error(`${anchor.acceptanceId}: invalid walkthrough diff anchor`);
    }
    const {repoId}=check;
    const candidate=input.work.candidates.find(item=>item.repoId===repoId).sha;
    const base=plan.baseShas[repoId];
    if (!verified.has(repoId)) {
      verifyCheckout(roots[repoId],base,candidate);
      verified.add(repoId);
    }
    const change=readChangedLine(roots[repoId],base,candidate,row);
    const testLine=readTestLine(attempts,check,anchor,row);
    const diffSha=row.side==='old' ? base : candidate;
    return `| ${code(anchor.acceptanceId)} | ${code(repoId+'@'+candidate)} | ${code(row.path+':'+row.line+' @ '+diffSha)} ${code(change)} | ${code(testLine)} |`;
  });
  return ['| Kabul ölçütü | Aday | Gerçek diff satırı | Gözlenen test sonucu |','| --- | --- | --- | --- |',...linked].join('\n');
}
