// Cog & Cabbage entry program — Node 22, standard library only.
//
// The playable game is plain static files under game/ (no network, no
// build step). This program is the hand-in step: it mirrors game/ and
// screenshots/ into the output folder (/output for the grader, or
// MAKEFUN_OUTPUT_DIR when set) and asks the vendored make.fun library
// to seal the result as dossier.json. The caps below mirror the
// scorer's, so an oversized screenshot or a missing cover fails here,
// loudly, instead of failing after submission.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error('Cog & Cabbage: ' + message);
  process.exit(1);
}

function mirrorGame(): void {
  if (!existsSync(join(here, 'game', 'index.html'))) {
    fail('game/index.html is missing beside main.ts — nothing to hand in');
  }
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
}

function mirrorScreenshots(): string[] {
  const dir = join(here, 'screenshots');
  if (!existsSync(dir)) fail('screenshots/ is missing — the judge needs real renders');
  const names = readdirSync(dir)
    .filter((name) => /\.(png|jpe?g)$/i.test(name))
    .sort();
  if (names.length < 3 || names.length > 4) {
    fail('expected 3 or 4 screenshots, found ' + names.length);
  }
  for (const name of names) {
    const bytes = statSync(join(dir, name)).size;
    if (bytes > 262144) fail('screenshot ' + name + ' is ' + bytes + ' bytes, over the 256 KiB cap');
  }
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  cpSync(dir, join(out, 'screenshots'), { recursive: true });
  return names;
}

// Count what is being handed in, so a stray huge asset or an empty
// game folder shows up in the local log before it reaches the scorer.
function gameStats(): { files: number; bytes: number } {
  let files = 0, bytes = 0;
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, name.name);
      if (name.isDirectory()) walk(path);
      else { files++; bytes += statSync(path).size; }
    }
  };
  walk(join(here, 'game'));
  return { files, bytes };
}

mirrorGame();
const shots = mirrorScreenshots();
const stats = gameStats();
if (stats.files === 0) fail('game/ is empty — nothing playable to hand in');
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) fail('dossier refused: ' + err.message);
  throw err;
}
console.log('Cog & Cabbage: game (' + stats.files + ' files, ' + stats.bytes + ' bytes) + '
  + shots.length + ' screenshots + dossier.json written to ' + out);
console.log('Cover (first by name): ' + shots[0]);
