// POP! GRAND PRIX — hand-in program.
// Copies the playable game and its screenshots into the output folder,
// then asks the vendored kit library to describe them as a dossier.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps this competition grades against: a 160 KiB source text budget,
// four screenshots of at most 256 KiB, and the plain-files limits for game/.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function freshCopy(name: string): void {
  const target = join(outDir, name);
  rmSync(target, { recursive: true, force: true });
  cpSync(join(here, name), target, { recursive: true });
}

mkdirSync(outDir, { recursive: true });
freshCopy('game');
freshCopy('screenshots');

const dossier = buildDossier(outDir, caps);
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log('POP! GRAND PRIX handed in: game, screenshots and dossier.json written to ' + outDir);
