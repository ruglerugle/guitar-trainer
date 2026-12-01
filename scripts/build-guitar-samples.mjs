// ギターの録音の音を作る：Karoryfer Samples「Shinyguitar」（CC0）のアコースティック（マイク録音）の wav から、
// アプリで鳴らす短い mp3 と manifest.json を作る。
//   node scripts/build-guitar-samples.mjs <Shinyguitar の Samples/acoustic を落としたフォルダ>
// 元の音源（約460MB）はリポジトリに入れない。必要なファイルだけを次の場所から取る：
//   https://github.com/sfzinstruments/karoryfer.shinyguitar （下の SOURCE_REVISION の版）
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE_REVISION = '57243cca85277dbcc120ce17c6178032f93c80f3';
const SRC = process.argv[2];
if (!SRC) { console.error('使い方: node scripts/build-guitar-samples.mjs <Samples/acoustic のフォルダ>'); process.exit(1); }
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'sounds', 'guitar');
mkdirSync(OUT, { recursive: true });

// 短3度ごとに録音されている音（名前 → MIDI 番号）
const NOTES = { db2: 37, e2: 40, gb2: 42, a2: 45, c3: 48, eb3: 51, gb3: 54, a3: 57, c4: 60, eb4: 63, gb4: 66, a4: 69, c5: 72, eb5: 75, gb5: 78, a5: 81, c6: 84 };
// 強さ：元の4段のうち 2・3・4 を「弱・中・強」に使う（1 はかなり弱く、練習の音には向かない）
const LAYERS = [{ key: 's', vl: 2 }, { key: 'm', vl: 3 }, { key: 'h', vl: 4 }];
const LEN = 3.2; // 秒。アプリの音は長くても 2〜3 秒で次の音になる
const FADE = 0.6;

const sha = (b) => createHash('sha256').update(b).digest('hex');
const files = [];
for (const [name, midi] of Object.entries(NOTES)) {
  for (const l of LAYERS) {
    const src = join(SRC, `${name}_vl${l.vl}_rr1_1.wav`);
    const file = `${midi}-${l.key}.mp3`;
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src,
      '-af', `atrim=0:${LEN},afade=t=out:st=${LEN - FADE}:d=${FADE}`,
      '-ac', '1', '-ar', '44100', '-b:a', '96k', join(OUT, file)]);
    const out = readFileSync(join(OUT, file));
    files.push({ midi, layer: l.key, sourceFile: `${name}_vl${l.vl}_rr1_1.wav`, sourceSha256: sha(readFileSync(src)), file, bytes: out.length, sha256: sha(out) });
  }
}
writeFileSync(join(OUT, 'manifest.json'), `${JSON.stringify({ source: 'Karoryfer Samples Shinyguitar (acoustic / microphone)', sourceRevision: SOURCE_REVISION, license: 'CC0-1.0', sampleRate: 44100, files }, null, 2)}\n`);
console.log(`${files.length} files, ${(files.reduce((s, f) => s + f.bytes, 0) / 1e6).toFixed(2)} MB → ${OUT}`);
