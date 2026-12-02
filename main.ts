// Terrace of Seasons — make.fun submission driver (Node 22, standard library only).
// Copies the offline game/ folder and staged screenshots/ into the output directory,
// then writes dossier.json with the vendored make.fun dossier builder.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryFolders(): void {
  mkdirSync(out, { recursive: true });
  const sourceGame = join(here, 'game');
  if (!existsSync(join(sourceGame, 'index.html'))) {
    throw new Error(`${sourceGame}/index.html is missing — nothing playable to submit`);
  }
  try {
    cpSync(sourceGame, join(out, 'game'), { recursive: true });
    mkdirSync(join(out, 'screenshots'), { recursive: true });
    if (existsSync(join(here, 'screenshots'))) {
      cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
    }
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`could not copy game/ and screenshots/ into ${out}: ${detail}`);
  }
}

function describeError(err: unknown): string {
  if (err instanceof DossierError) return `dossier rejected: ${err.message}`;
  return err instanceof Error ? `${err.name}: ${err.message}` : String(err);
}

function main(): void {
  try {
    copyEntryFolders();
  } catch (err) {
    console.error(`main.ts: ${describeError(err)}`);
    process.exitCode = 1;
    return;
  }
  try {
    const dossierPath = join(out, 'dossier.json');
    writeFileSync(dossierPath, buildDossier(out, caps));
    console.log(`main.ts: wrote ${dossierPath}`);
  } catch (err) {
    console.error(`main.ts: ${describeError(err)}`);
    process.exitCode = 1;
  }
}

main();
