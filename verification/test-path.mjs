import { existsSync } from 'node:fs';
import { delimiter, join } from 'node:path';

export function environmentWithoutRtk() {
  const env = { ...process.env };
  const pathKeys = Object.keys(env).filter(key => key.toUpperCase() === 'PATH');
  const directories = (env[pathKeys[0]] ?? '').split(delimiter)
    .map(entry => entry.replace(/^"(.*)"$/, '$1'))
    .filter(Boolean);
  const names = process.platform === 'win32'
    ? ['rtk', 'rtk.exe', 'rtk.com', 'rtk.cmd', 'rtk.bat']
    : ['rtk'];
  for (const key of pathKeys) delete env[key];
  env.PATH = directories.filter(directory => !names.some(name => existsSync(join(directory, name)))).join(delimiter);
  return env;
}
