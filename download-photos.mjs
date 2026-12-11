#!/usr/bin/env node
/**
 * Downloads every demo photo (Unsplash License) into public/photos and records them in
 * src/data/local-photos.json, so the app serves them itself instead of hotlinking.
 *
 *   npm run photos
 *
 * Want your own pictures instead? Put a JPG with the same file name into public/photos
 * (e.g. public/photos/1568632234157-ce7aecd03d0d.jpg) — the app uses whatever is there.
 */
import { mkdir, readFile, readdir, writeFile, stat } from "node:fs/promises";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const out = join(root, "public/photos");
await mkdir(out, { recursive: true });

const files = [];
for (const dir of ["src/data", "src/components"]) {
  for (const f of await readdir(join(root, dir))) if (/\.tsx?$/.test(f)) files.push(join(root, dir, f));
}
const ids = new Set();
for (const f of files) for (const m of (await readFile(f, "utf8")).matchAll(/"(\d{10,13}-[0-9a-f]{12})"/g)) ids.add(m[1]);

const done = [];
for (const id of ids) {
  const file = join(out, `${id}.jpg`);
  const exists = await stat(file).then(() => true, () => false);
  if (!exists) {
    const res = await fetch(`https://images.unsplash.com/photo-${id}?auto=format&fm=jpg&fit=crop&w=1000&q=74`);
    if (!res.ok) { console.warn(`skip ${id}: HTTP ${res.status}`); continue; }
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
    console.log(`saved ${id}`);
  }
  done.push(id);
}
await writeFile(join(root, "src/data/local-photos.json"), JSON.stringify(done.sort(), null, 2) + "\n");
console.log(`${done.length}/${ids.size} photos available locally.`);
