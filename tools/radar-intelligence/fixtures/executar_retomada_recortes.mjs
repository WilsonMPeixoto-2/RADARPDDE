// PostgreSQL WASM disposable; never connects to the institutional database.
// Install @electric-sql/pglite in a separate directory, then run this script there.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const require = createRequire(resolve(process.cwd(),'package.json'));
const { PGlite } = require('@electric-sql/pglite');
const steps = JSON.parse(readFileSync(process.argv[2],'utf8'));
const db = new PGlite();
let checks = 0;
try {
  for (const s of steps) {
    if (s.setup) { await db.exec(s.setup); continue; }
    const { rows } = await db.query(s.sql);
    if (s.expected) { assert.equal(rows[0].resultado,s.expected); checks++; }
    if (s.point) {
      const pts = rows[0].pontos_de_retomada;
      assert.equal(pts.length,1);
      const p = pts[0];
      for (const k of ['programa','tarefa','estado']) assert.equal(p[k],s.point[k]);
      assert(p.candidatos.some(c=>c.rodada===s.point.rodada));
      if (s.historical) {
        assert(rows[0].rodadas_identificadas.some(x=>x.run_id===s.historical));
        assert(!p.candidatos.some(x=>x.rodada===s.historical));
      }
      if(s.ids) assert.deepEqual(rows[0].rodadas_identificadas.find(x=>x.run_id==='registro-amplo').memoria.map(x=>x.dados.id),s.ids);
      checks++;
    }
  }
  console.log(checks+' cenários PostgreSQL aprovados');
} finally { await db.close(); }
