import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { defaults, validSettings, type Settings } from './substitutions.js';

function read(file: string): Settings {
  const parsed: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!validSettings(parsed)) throw Error();
  return parsed;
}

export function loadSettings(file: string) {
  try { return read(file); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return defaults;
    throw error;
  }
}

// Small private profile file. Serialize checks and replacement in one main-process turn.
export function saveSettings(file: string, previous: unknown, next: unknown) {
  if (!validSettings(next)) throw Error();
  const current = loadSettings(file);
  // A retry can follow a lost reply after the atomic rename.
  if (isDeepStrictEqual(current,next) && fs.existsSync(file)) return current;
  if (!isDeepStrictEqual(current,previous)) throw Error();
  const temp = file + '.' + randomUUID() + '.tmp';
  const descriptor = fs.openSync(temp,'wx',0o600);
  try {
    try {
      fs.writeFileSync(descriptor,JSON.stringify(next));
      fs.fsyncSync(descriptor);
    } finally { fs.closeSync(descriptor); }
    if (!isDeepStrictEqual(read(temp),next)) throw Error();
    fs.renameSync(temp,file);
    const saved = read(file);
    if (!isDeepStrictEqual(saved,next)) throw Error();
    return saved;
  } finally { fs.rmSync(temp,{force:true}); }
}
