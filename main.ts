// VOID ORCHARD — the hand-in program. Copies game/ and screenshots/ from
// this repository to the output directory and writes dossier.json with the
// kit's buildDossier, byte for byte as the scorer rebuilds it. Standard
// library only, no network, no build step: `node main.ts`.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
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

mkdirSync(outDir, { recursive: true });

// Clear any previous hand-in so a re-run writes exactly the same bytes.
rmSync(resolve(outDir, 'game'), { recursive: true, force: true });
rmSync(resolve(outDir, 'screenshots'), { recursive: true, force: true });
rmSync(resolve(outDir, 'dossier.json'), { force: true });

cpSync(resolve(repoRoot, 'game'), resolve(outDir, 'game'), { recursive: true });
cpSync(resolve(repoRoot, 'screenshots'), resolve(outDir, 'screenshots'), { recursive: true });

writeFileSync(resolve(outDir, 'dossier.json'), buildDossier(outDir, CAPS));

console.log(`VOID ORCHARD handed in to ${outDir}`);
