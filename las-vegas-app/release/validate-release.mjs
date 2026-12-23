import fs from 'node:fs';
import assert from 'node:assert/strict';
const read = name => JSON.parse(fs.readFileSync(new URL('../'+name, import.meta.url),'utf8'));
const app=read('app.json').expo, eas=read('eas.json'), store=read('store.config.json');
assert.equal(app.ios.bundleIdentifier,'com.ozaapex.lasvegas');
assert.equal(app.ios.supportsTablet,false);
assert.equal(app.version,store.apple.version);
assert.equal(store.apple.release.automaticRelease,false);
assert.equal(eas.cli.appVersionSource,'remote');
assert.equal(eas.build.production.distribution,'store');
assert.equal(app.ios.privacyManifests.NSPrivacyTracking,false);
assert.equal(app.ios.privacyManifests.NSPrivacyCollectedDataTypes.length,4);
assert.deepEqual(Object.keys(store.apple.info).sort(),['ar-SA','en-US','he']);
for (const [locale,m] of Object.entries(store.apple.info)){
  for(const field of ['title','subtitle'])assert.ok([...m[field]].length<=30,locale+' '+field);
  assert.ok([...m.description].length<=4000,locale+' description');
  assert.ok(Buffer.byteLength(m.keywords.join(','),'utf8')<=100,locale+' keywords');
  assert.ok([...m.promoText].length<=170,locale+' promoText');
  for(const field of ['marketingUrl','supportUrl','privacyPolicyUrl','privacyChoicesUrl'])assert.equal(new URL(m[field]).protocol,'https:');
}
const icon=fs.readFileSync(new URL('../assets/icon.png',import.meta.url));
assert.equal(icon.readUInt32BE(16),1024);assert.equal(icon.readUInt32BE(20),1024);assert.equal(icon[25],2,'Store icon must be RGB (no alpha)');
const flow=fs.readFileSync(new URL('../.maestro/store-screenshots.yaml',import.meta.url),'utf8');
assert.ok(!/tapOn:\s*\n\s*(?:id|text):.*(?:send|checkout|WhatsApp)/i.test(flow));
console.log('Release metadata, signing profile, privacy declaration, screenshot flow and 1024px RGB icon validated.');
