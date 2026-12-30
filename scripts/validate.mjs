import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {variables,render,validateRules} from '../src/core.js';
const recipes=JSON.parse(await readFile(new URL('../data/recipes.json',import.meta.url),'utf8'));
const ids=new Set();
for(const r of recipes){
  assert.match(r.id,/^[a-z][a-z0-9-]+$/);assert(!ids.has(r.id),`Duplicate ID ${r.id}`);ids.add(r.id);
  for(const field of ['title','category','description','prompt'])assert(typeof r[field]==='string'&&r[field].trim(),`Missing ${field} in ${r.id}`);
  assert(r.tags.length>=1&&r.review.length>=2&&r.rules.length>=1,`Missing recipe supporting material in ${r.id}`);
  for(const key of variables(r.prompt))assert(typeof r.values[key]==='string'&&r.values[key].trim(),`Missing sample ${key} in ${r.id}`);
  assert(render(r.prompt,r.values).trim());validateRules(r.rules);
}
assert.equal(recipes.length,24,'Update the documented recipe count when changing the library.');
console.log(`Validated ${recipes.length} original recipes, sample inputs, review questions, and response rules.`);
