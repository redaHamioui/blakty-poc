#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const IMAGES_DIR = path.resolve('src/assets/images');
const HERO_SRC = path.join(IMAGES_DIR, 'worldwide_plates_hero_1798546307805.jpg');

function sizeKb(filePath) {
  return (fs.statSync(filePath).size / 1024).toFixed(1);
}

function optimizeHero() {
  if (!fs.existsSync(HERO_SRC)) {
    console.log('[hero] Source already migrated, checking hero-worldwide-plates-*');
    return;
  }
  const outputs = [
    { out: 'hero-worldwide-plates-640.avif', args: ['-resize', '640x>', '-quality', '48'] },
    { out: 'hero-worldwide-plates-1024.avif', args: ['-resize', '1024x>', '-quality', '50'] },
    { out: 'hero-worldwide-plates-640.webp', args: ['-resize', '640x>', '-quality', '74'] },
    { out: 'hero-worldwide-plates-1024.webp', args: ['-resize', '1024x>', '-quality', '76'] },
    { out: 'hero-worldwide-plates-1024.jpg', args: ['-resize', '1024x>', '-strip', '-quality', '74', '-interlace', 'Plane'] },
  ];
  for (const { out, args } of outputs) {
    const dest = path.join(IMAGES_DIR, out);
    execFileSync('convert', [HERO_SRC, ...args, dest], { stdio: 'inherit' });
    console.log(`[hero] ${out}: ${sizeKb(dest)} KB`);
  }
}

function optimizeProductJpegs() {
  const files = fs.readdirSync(IMAGES_DIR).filter((f) =>
    /^(eshop_|blakty_|morocco_plates_hero_bg_).*\.jpg$/i.test(f),
  );
  for (const file of files) {
    const full = path.join(IMAGES_DIR, file);
    const before = fs.statSync(full).size;
    const tmp = `${full}.opt.jpg`;
    const isBg = file.startsWith('morocco_plates_hero_bg_');
    const maxW = isBg ? '1024x>' : '800x>';
    const q = isBg ? '68' : '66';
    execFileSync(
      'convert',
      [full, '-resize', maxW, '-strip', '-interlace', 'Plane', '-quality', q, tmp],
      { stdio: 'inherit' },
    );
    const after = fs.statSync(tmp).size;
    if (after < before) {
      fs.renameSync(tmp, full);
      console.log(`[opt] ${file}: ${(before / 1024).toFixed(0)}KB -> ${(after / 1024).toFixed(0)}KB`);
    } else {
      fs.unlinkSync(tmp);
      console.log(`[skip] ${file}: already compact (${(before / 1024).toFixed(0)}KB)`);
    }
  }
}

optimizeHero();
optimizeProductJpegs();

const allFiles = fs.readdirSync(IMAGES_DIR);
const totalBytes = allFiles.reduce((sum, f) => sum + fs.statSync(path.join(IMAGES_DIR, f)).size, 0);
console.log(`[total] ${allFiles.length} files, ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
