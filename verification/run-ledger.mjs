import {createHash} from 'node:crypto';
import {lstatSync, readdirSync, readFileSync, realpathSync} from 'node:fs';
import {isAbsolute, join, relative} from 'node:path';
import {isDeepStrictEqual} from 'node:util';

const uuid='[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const recordName=new RegExp(`^${uuid}\\.json$`);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const identityFields=['sequence','checkId','issue','packageVersion','scopeHash','beforeSha'];
export const attemptFile = sequence => `attempt-${String(sequence).padStart(8,'0')}.json`;
export const sameLedgerJob = (attempt, work) => isDeepStrictEqual(attempt.issue,work.issue)
  && attempt.packageVersion===work.packageVersion && attempt.scopeHash===work.scopeHash;

function readEvidence(path) {
  if (!lstatSync(path).isFile()) throw new Error('ledger evidence path is not a regular file');
  return readFileSync(path);
}

function ledgerFiles(directory) {
  return readdirSync(directory).sort();
}

export function readAttemptLedger(path) {
  if (typeof path!=='string' || !isAbsolute(path) || !lstatSync(path).isDirectory()) throw new Error('runsDirectory must be an absolute, regular directory');
  const directory=realpathSync.native(path);
  const files=ledgerFiles(directory);
  const expected=new Set();
  const hashes=[];
  const starts=files.filter(name=>name.startsWith('attempt-'));
  const attempts=starts.map((name,index)=>{
    const sequence=index+1;
    if (name!==attemptFile(sequence)) throw new Error(`ledger sequence is incomplete at attempt ${sequence}`);
    const startBytes=readEvidence(join(directory,name));
    const attempt=JSON.parse(startBytes.toString('utf8'));
    if (!attempt || attempt.sequence!==sequence || typeof attempt.checkId!=='string' || !attempt.checkId
      || typeof attempt.recordFile!=='string' || !recordName.test(attempt.recordFile) || expected.has(attempt.recordFile)
      || !/^[a-f0-9]{64}$/.test(attempt.scopeHash) || !/^[a-f0-9]{40}$/.test(attempt.beforeSha)) throw new Error(`invalid ledger start at attempt ${sequence}`);

    const outputFile=attempt.recordFile.replace(/\.json$/,'.txt');
    const recordBytes=readEvidence(join(directory,attempt.recordFile));
    const record=JSON.parse(recordBytes.toString('utf8'));
    if (!record || !identityFields.every(key=>isDeepStrictEqual(attempt[key],record[key]))) throw new Error(`ledger result identity mismatch at attempt ${sequence}`);
    const outputPath=join(directory,outputFile);
    if (typeof record.outputPath!=='string' || !isAbsolute(record.outputPath) || relative(outputPath,record.outputPath)!==''
      || digest(readEvidence(outputPath))!==record.outputSha256) throw new Error(`ledger output mismatch at attempt ${sequence}`);

    expected.add(name);
    expected.add(attempt.recordFile);
    expected.add(outputFile);
    hashes.push([digest(startBytes),digest(recordBytes)]);
    return {...attempt,record};
  });
  if (files.some(name=>!expected.has(name)) || !isDeepStrictEqual(files,ledgerFiles(directory))) throw new Error('ledger contains unbound or changing attempt files');
  return {directory,attempts,receipt:{count:attempts.length,sha256:digest(JSON.stringify(hashes))}};
}
