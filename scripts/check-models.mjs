// Reports size, dimensions, pivot and materials for every GLB in public/models.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

for (const name of readdirSync('public/models', { recursive: true }).filter(f => f.endsWith('.glb'))) {
  const file = readFileSync(join('public/models', name));
  try {
    const gltf = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString());
    const boxes = gltf.meshes.flatMap(m => m.primitives.map(p => gltf.accessors[p.attributes.POSITION]));
    const min = [0, 1, 2].map(i => Math.min(...boxes.map(a => a.min[i])));
    const size = [0, 1, 2].map(i => (Math.max(...boxes.map(a => a.max[i])) - min[i]).toFixed(2));
    const kb = Math.round(file.length / 1024);
    const limit = /low.?poly/i.test(name) ? 600 : 3000;
    console.log(`${kb > limit ? 'TOO BIG' : 'ok'}  ${name}  ${kb} KB  ${size.join('x')}  lowest y ${min[1].toFixed(2)}  materials ${gltf.materials?.length ?? 0}  ${gltf.extensionsUsed?.join(',') ?? ''}`);
  } catch {
    console.log(`BROKEN  ${name}`);
  }
}
