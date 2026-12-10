import {createHash} from 'node:crypto';
import {lstatSync, readFileSync, readdirSync, realpathSync, writeFileSync} from 'node:fs';
import {isAbsolute, relative, resolve, sep} from 'node:path';
import {isDeepStrictEqual} from 'node:util';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const object = value => value!==null && typeof value==='object' && !Array.isArray(value);

function manifestPath(path) {
  if (typeof path!=='string' || !isAbsolute(path)) throw new Error('QA test surface manifest path must be absolute');
  return path;
}

function scanFiles(root, selectors) {
  if (!Array.isArray(selectors) || !selectors.length || new Set(selectors).size!==selectors.length) {
    throw new Error('QA test surface needs explicit, unique path selectors');
  }
  const files=new Map();

  function scan(path, directory) {
    const target=resolve(root,path);
    const entry=lstatSync(target,{throwIfNoEntry:false});
    if (!(directory ? entry?.isDirectory() : entry?.isFile())) {
      throw new Error(`QA test surface expected a ${directory?'directory':'regular file'} at ${path}`);
    }
    const observed=realpathSync.native(target);
    if (relative(root,observed).split(sep).join('/')!==path) {
      throw new Error(`QA test surface path resolves to a different path: ${path}`);
    }
    if (directory) {
      for (const child of readdirSync(observed,{withFileTypes:true,encoding:'buffer'})) {
        const name=child.name.toString('utf8');
        if (!Buffer.from(name,'utf8').equals(child.name)) throw new Error(`QA test surface contains a filename that is not UTF-8 in ${path}`);
        scan(`${path}/${name}`,child.isDirectory());
      }
    } else {
      files.set(path,digest(readFileSync(observed)));
    }
  }

  for (const selector of selectors) {
    const directory=typeof selector==='string' && selector.endsWith('/');
    const path=directory ? selector.slice(0,-1) : selector;
    if (typeof path!=='string' || path.split('/').some(part=>!part || part==='.' || part==='..' || /[\\:\0]/.test(part))) {
      throw new Error('QA test surface selectors must be canonical checkout-relative paths');
    }
    scan(path,directory);
  }
  return [...files.keys()].sort().map(path=>({path,sha256:files.get(path)}));
}

function measureRepositories(work, checkoutRoots, selectors) {
  if (!object(selectors) || !work.repoIds.length || !isDeepStrictEqual(Object.keys(selectors).sort(),[...work.repoIds].sort())) {
    throw new Error('QA test surface must cover exactly the work package repositories');
  }
  return work.repoIds.map(repoId=>{
    const paths=selectors[repoId];
    return {repoId,paths,files:scanFiles(checkoutRoots[repoId],paths)};
  });
}

export function freezeTestSurface(input, checkoutRoots) {
  const path=manifestPath(input.testSurfacePath);
  const {issue,packageVersion,scopeHash}=input.work;
  const repositories=measureRepositories(input.work,checkoutRoots,input.testSurfacePaths);
  const bytes=Buffer.from(JSON.stringify({issue,packageVersion,scopeHash,repositories},null,2)+'\n','utf8');
  writeFileSync(path,bytes,{flag:'wx',flush:true});
  return {sha256:digest(bytes)};
}

export function verifyTestSurface(input, checkoutRoots) {
  const path=manifestPath(input.testSurfacePath);
  if (!lstatSync(path,{throwIfNoEntry:false})?.isFile()) throw new Error('QA test surface manifest must be a regular file');
  const bytes=readFileSync(path);
  if (digest(bytes)!==input.testSurfaceSha256) throw new Error('QA test surface manifest does not match the trusted checkpoint SHA-256');
  const manifest=JSON.parse(bytes.toString('utf8'));
  const {issue,packageVersion,scopeHash}=input.work;
  if (!object(manifest) || !isDeepStrictEqual(manifest.issue,issue) || manifest.packageVersion!==packageVersion || manifest.scopeHash!==scopeHash) {
    throw new Error('QA test surface manifest does not match the work package');
  }
  if (!Array.isArray(manifest.repositories) || manifest.repositories.length!==input.work.repoIds.length ||
      !manifest.repositories.every(repo=>object(repo) && input.work.repoIds.includes(repo.repoId))) {
    throw new Error('QA test surface must cover exactly the work package repositories');
  }
  const selectors=Object.fromEntries(manifest.repositories.map(({repoId,paths})=>[repoId,paths]));
  for (const {repoId,files} of measureRepositories(input.work,checkoutRoots,selectors)) {
    const frozen=manifest.repositories.find(repo=>repo.repoId===repoId);
    if (!isDeepStrictEqual(files,frozen.files)) {
      throw new Error(`${repoId}: QA test surface membership or content changed`);
    }
  }
}
