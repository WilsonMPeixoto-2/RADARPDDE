const test = require('node:test');
const assert = require('node:assert/strict');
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
