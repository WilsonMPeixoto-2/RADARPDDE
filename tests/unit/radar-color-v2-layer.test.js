const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../../src/domain/radar-color-v2.js');
const {createLayer} = require('../../src/integration/radar-color-v2-layer.js');
function fixture() {
  const original = {'background-image':'linear-gradient(180deg,#2a0f5f,#160b35)','color':'#047857','padding':'12px','width':'80px','background-color':'#ffffff'};
  const values={...original}; let writes=0;
  const style = {[Symbol.iterator]:function*(){yield* Object.keys(values);},getPropertyValue:key=>values[key],getPropertyPriority:key=>key==='color'?'important':'',setProperty(key,value,priority){assert.equal(priority,key==='color'?'important':'');values[key]=value;writes++;}};
  const external={...style,setProperty(){assert.fail('External sheet must not change');}};
  const root={location:new URL('https://preview.invalid/'),document:{styleSheets:[{href:'https://preview.invalid/styles.css',cssRules:[{style}]},{href:'https://other.invalid/styles.css',cssRules:[{style:external}]}]}};
  return {root,original,values,writes:()=>writes};
}
test('preserves geometry and priority, transforms the original gradient and restores it exactly',()=>{
  const {root,original,values,writes}=fixture(),layer=createLayer(root,engine);
  assert.equal(layer.setPreferences({}),0);assert.equal(writes(),0);assert.deepEqual(values,original);
  layer.setPreferences({accent:'orchid',tone:'warm'});
  assert.notEqual(values['background-image'],original['background-image']);
  assert.ok(values['background-image'].startsWith('linear-gradient(180deg,'));
  assert.notEqual(values['background-color'],original['background-color']);
  assert.equal(values.padding,original.padding);assert.equal(values.width,original.width);
  const count=writes();layer.refresh();assert.equal(writes(),count);
  layer.setPreferences({accent:'deep'});layer.setPreferences({});assert.deepEqual(values,original);
});

test('between neutral resets the same surface rules reuse color variables', () => {
  const { root, original, values, writes } = fixture();
  const variables = new Map();
  root.CSS = { supports: () => true };
  root.document.documentElement = { style: {
    setProperty(name, value) { variables.set(name, value); },
    removeProperty(name) { variables.delete(name); }
  } };
  const layer = createLayer(root, engine);
  layer.setPreferences({ accent: 'orchid', temperature: 0 });
  const neutral = { ...values };
  layer.setPreferences({ accent: 'orchid', temperature: 20 });
  const { 'background-color': background } = values;
  assert.match(background, /^rgb\(var\(--radar-appearance-rgb-[\da-f]+\)\)$/);
  const channels = new Map(variables);
  const count = writes();
  layer.setPreferences({ accent: 'orchid', temperature: 70 });
  assert.equal(values['background-color'], background);
  assert.equal(writes(), count);
  assert.notDeepEqual(variables, channels);
  layer.setPreferences({ accent: 'orchid', temperature: 0 });
  assert.deepEqual(values, neutral);
  assert.equal(variables.size, 0);
  layer.setPreferences({ temperature: 0 });
  assert.deepEqual(values, original);
});
