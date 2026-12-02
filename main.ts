// Wordbrew's hand-in program (Node 22, standard library only): copy the
// game and its screenshots into the output directory, then write the
// dossier the house library builds from them. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(outDir, { recursive: true });
  for (const name of ['game', 'screenshots']) {
    const target = join(outDir, name);
    rmSync(target, { recursive: true, force: true });
    cpSync(join(repoRoot, name), target, { recursive: true });
  }
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`Wordbrew handed in: ${outDir} (${dossier.length} byte dossier)`);
}

handIn();
