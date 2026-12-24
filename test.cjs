const assert=require('node:assert/strict');
const {scoreGuess,getRandomWord}=require('./script.js');
assert.deepEqual(scoreGuess('allee','apple').map(t=>t.status),['correct','present','absent','absent','correct']);
assert.deepEqual(scoreGuess('eerie','serve').map(t=>t.status),['absent','correct','correct','absent','correct']);
assert.deepEqual(scoreGuess('ABASE','abase').map(t=>t.status),Array(5).fill('correct'));
assert.throws(()=>scoreGuess('a1','ab'));assert.throws(()=>scoreGuess('a','ab'));
assert.equal(getRandomWord([{word:'a'},{word:'b'}],'a').word,'b');
const words=require('./words.json');assert(words.length>980);assert.equal(new Set(words.map(w=>w.word)).size,words.length);
for(const w of words){assert.match(w.word,/^[a-z]+$/);assert(w.definition.length>0);assert(!w.definition.includes('\ufffd'));}
console.log('Scoring and vocabulary checks passed: '+words.length+' words.');
