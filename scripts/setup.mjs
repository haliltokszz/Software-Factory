import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
const args = process.argv.slice(2);
const usage = 'Kullanım: node scripts/setup.mjs [--verify]';

function runRtk(args) {
  const result = spawnSync('rtk', args, { cwd: root, stdio: 'inherit' });
  if (result.error?.code === 'ENOENT') {
    throw new Error('RTK PATH üzerinde bulunamadı. RTK kurulumunu tamamlayıp tekrar çalıştır.');
  }
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`rtk ${args.join(' ')} başarısız oldu (${result.status ?? result.signal}).`);
}

function setup() {
  if (args.length === 1 && ['--help', '-h'].includes(args[0])) {
    console.log(usage);
    return;
  }
  if (args.length > 1 || (args.length === 1 && args[0] !== '--verify')) throw new Error(usage);

  const files = [
    '.agents/skills/factory/SKILL.md',
    '.codex/config.toml',
    'factory-policy.md',
    'docs/agents/issue-tracker.md',
    'docs/agents/triage-labels.md',
    'docs/agents/domain.md'
  ];
  for (const file of files) {
    if (!existsSync(join(root, file))) throw new Error(`Eksik repo dosyası: ${file}`);
  }
  runRtk(['proxy', 'git', 'rev-parse', '--show-toplevel']);
  runRtk(['proxy', process.execPath, 'verification/contracts.mjs', '--registry', 'projects.json']);
  if (args[0] === '--verify') {
    runRtk(['proxy', process.execPath, '--test',
      'verification/contracts.test.mjs', 'verification/record-check.test.mjs', 'verification/validate-delivery.test.mjs']);
  }

  const mattSkill = 'skills/setup-matt-pocock-skills/SKILL.md';
  const skillRoots = [join(root, '.agents'), join(homedir(), '.agents'), process.env.CODEX_HOME || join(homedir(), '.codex')];
  const mattAvailable = skillRoots.some(path => existsSync(join(path, mattSkill)));
  console.log(`Matt Pocock repo ayarları mevcut. Setup skill dosyası ${mattAvailable ? 'bulundu' : 'taranan skill dizinlerinde bulunamadı'}.`);

  const registry = JSON.parse(readFileSync(join(root, 'projects.json'), 'utf8'));
  const registeredRoot = registry.factory.localPath.replaceAll('\\', '/');
  const localRoot = root.replaceAll('\\', '/');
  const matches = process.platform === 'win32' ? registeredRoot.toLowerCase() === localRoot.toLowerCase() : registeredRoot === localRoot;
  if (!matches) console.log('Checkout yolu kayıtlı Factory yolundan farklı. Yönetilen işten önce projects.json ve .codex/config.toml için docs/agents/windows-setup.md rehberini incele.');

  console.log('Bu klasörü Codex’te aç, yeni bir sohbet başlat ve $factory durum yaz.');
}

try {
  setup();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
