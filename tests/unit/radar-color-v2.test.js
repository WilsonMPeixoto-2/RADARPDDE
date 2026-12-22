const test = require('node:test');
const assert = require('node:assert/strict');
const fc = require('fast-check');
const engine = require('../../src/domain/radar-color-v2.js');
const brand = '#7c3aed';
const reference = ['#2a0f5f','#201044','#160b35','#7c3aed','#a78bfa','#f8f7fc'];
test('original and neutral preserve every color literal and gradient exactly', () => {
  const value = 'linear-gradient(180deg, #2a0f5f 0%, rgba(124, 58, 237, 0.22) 50%, #160b35 100%)';
  assert.equal(engine.transform(value, {accent:'original',tone:'neutral'}), value);
  for (const v of reference) assert.equal(engine.transform(v, {}), v);
});
test('each institutional preset has a visibly distinct brand accent', () => {
  const colors = engine.PRESETS.map(p => engine.transform(brand,{accent:p.id}));
  for (let i=0;i<colors.length;i++) for(let j=i+1;j<colors.length;j++) {
    assert.ok(engine.distance(colors[i],colors[j])>=0.035, `${colors[i]} vs ${colors[j]}`);
  }
  for(const c of colors) assert.ok(engine.contrast('#ffffff',c)>=4.5, c);
});
test('the three preview proposals are distinguishable in the light and dark accent roles', () => {
  const proposals = engine.PRESETS.filter(preset => preset.experimental);
  assert.deepEqual(proposals.map(preset => preset.id), ['blue-lilac', 'imperial-violet', 'mauve']);
  assert.equal(engine.PRESETS.filter(preset => !preset.experimental).length, 6);
  for (const source of ['#6d28d9', '#9d7dfc']) {
    for (const proposal of proposals) {
      const color = engine.transform(source, { accent: proposal.id });
      for (const other of engine.PRESETS) {
        if (proposal === other) continue;
        const neighbor = engine.transform(source, { accent: other.id });
        assert.ok(engine.distance(color, neighbor) >= 0.035, `${source}: ${proposal.id} ${color} vs ${other.id} ${neighbor}`);
      }
    }
  }
});
test('warm and cool surfaces are distinct but warm is not yellow', () => {
  for(const color of ['#ffffff','#f8f7fc','#f1ecf9']) {
    const warm=engine.transform(color,{tone:'warm'},'surface');
    const cool=engine.transform(color,{tone:'cool'},'surface');
    assert.ok(engine.distance(warm,cool)>=0.009);
    assert.ok(engine.toLch(warm).h>=280 && engine.toLch(warm).h<=355, warm);
    assert.ok(engine.toLch(warm).c<=0.038,warm);
  }
});
test('gradient layers, transparency, positions and non-color parts survive', () => {
  const value='radial-gradient(circle at 18% 3%, rgba(167, 139, 250, 0.24), transparent 31%), linear-gradient(180deg, #2a0f5f 0%, #160b35 100%)';
  const output=engine.transform(value,{accent:'orchid'});
  assert.notEqual(output,value);
  assert.match(output,/radial-gradient\(circle at 18% 3%, rgba\(\d+, \d+, \d+, 0\.24\), transparent 31%\), linear-gradient\(180deg, #[a-f\d]{6} 0%, #[a-f\d]{6} 100%\)/);
  assert.equal(engine.transform('url("/image#7c3aed.svg")',{accent:'orchid'}),'url("/image#7c3aed.svg")');
});
test('semantic families preserve chroma and contrast of documented reference pairs', () => {
  const pairs=[['#047857','#ecf9f5'],['#b91c1c','#fef0f0'],['#92400e','#fcf4eb'],['#2563eb','#eaf2ff']];
  for(const p of engine.PRESETS) for(const [fg,bg] of pairs) {
    const x=engine.transform(fg,{accent:p.id}),y=engine.transform(bg,{accent:p.id});
    assert.ok(engine.toLch(x).c >= engine.toLch(fg).c-.003, `${p.id}: ${fg} => ${x}`);
    assert.ok(engine.contrast(x,y)>=Math.max(4.5,engine.contrast(fg,bg)-.05), `${p.id}: ${x} on ${y}`);
  }
});
test('unknown colors and unsupported syntax remain unchanged',()=> {
  assert.equal(engine.transform('#ff00aa',{accent:'orchid'}),'#ff00aa');
  assert.equal(engine.transform('color(display-p3 1 0 .4)',{accent:'orchid'}),'color(display-p3 1 0 .4)');
});
test('the preview swatch describes the actual canonical accent',()=>{
  for(const p of engine.PRESETS) assert.equal(engine.transform(brand,{accent:p.id}),p.color);
});
test('surface temperature preserves the lightness hierarchy of card, page and input',()=>{
  for(const tone of ['warm','cool']) {
    const values=['#ffffff','#f8f7fc','#f1ecf9'].map(c=>engine.toLch(engine.transform(c,{tone},'surface')).l);
    assert.ok(values[0]>values[1]+.008 && values[1]>values[2]+.008,`${tone}: ${values}`);
  }
});

test('migrates temperature preferences without changing the chosen appearance', () => {
  const existing = { accent: 'orchid', density: 'compact', textSize: 'large' };
  for (const [tone, temperature] of [['cool', -100], ['neutral', 0], ['warm', 100]]) {
    assert.deepEqual(engine.normalize({ ...existing, tone }), { ...existing, temperature });
  }
  assert.equal(engine.normalize({ tone: 'warm', temperature: 0 }).temperature, 0);
  assert.equal(engine.normalize({ temperature: -101 }).temperature, -100);
  assert.equal(engine.normalize({ temperature: 101 }).temperature, 100);
  for (const temperature of [null, '55', Infinity, NaN]) {
    assert.equal(engine.normalize({ temperature, tone: 'warm' }).temperature, 0);
  }
  assert.deepEqual(engine.normalize(null), engine.DEFAULTS);
});

test('temperature moves between the V2 endpoints and returns exactly to the center', () => {
  const paint = temperature => engine.transform('#f8f7fc', { temperature }, 'surface');
  assert.equal(paint(-100), '#eaf3ff');
  assert.equal(paint(0), '#f8f7fc');
  assert.equal(paint(100), '#fbeef6');
  for (const direction of [-1, 1]) {
    const steps = [0, 25, 50, 75, 100].map(value => paint(direction * value));
    assert.equal(new Set(steps).size, steps.length);
    assert.ok(engine.distance(steps[0], paint(direction)) < 0.004);
    for (let i = 1; i < steps.length; i++) {
      assert.ok(engine.distance(steps[i - 1], steps[i]) < 0.015, steps.join(' → '));
    }
  }
});

test('temperature preserves roles, alpha and surface order throughout the range', async () => {
  await fc.assert(fc.property(
    fc.integer({ min: -100, max: 100 }),
    fc.constantFrom(...engine.PRESETS.map(preset => preset.id)),
    (temperature, accent) => {
      const options = { temperature, accent };
      const [card, page, input] = ['#ffffff', '#f8f7fc', '#f1ecf9']
        .map(color => engine.toLch(engine.transform(color, options, 'surface')).l);
      assert.ok(card > page + 0.008 && page > input + 0.008, JSON.stringify(options));
      for (const [foreground, background] of [['#047857', '#ecf9f5'], ['#b91c1c', '#fef0f0']]) {
        const fg = engine.transform(foreground, options);
        const bg = engine.transform(background, options, 'surface');
        assert.equal(fg, engine.transform(foreground, { accent }));
        assert.equal(bg, engine.transform(background, { accent }));
        assert.ok(engine.contrast(fg, bg) >= 4.5);
      }
      const gradient = 'linear-gradient(90deg, #f8f7fc66, rgba(241, 236, 249, 0.25) 65%)';
      assert.match(
        engine.transform(gradient, options, 'surface'),
        /^linear-gradient\(90deg, #[\da-f]{6}66, rgba\(\d+, \d+, \d+, 0\.25\) 65%\)$/
      );
    }
  ), { seed: 20261210 });
});
