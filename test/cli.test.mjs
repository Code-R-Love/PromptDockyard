import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=mkdtempSync(join(tmpdir(),'promptdockyard-test-'));
after(()=>rmSync(dir,{recursive:true,force:true}));
const cli=fileURLToPath(new URL('../bin/dock.mjs',import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
const fixture=(name,content)=>{const path=join(dir,name);writeFileSync(path,content);return path;};
test('CLI lists all recipes and renders a sample as messages JSON',()=>{
  const list=run('list','--json');assert.equal(list.status,0);assert.equal(JSON.parse(list.stdout).length,24);
  const rendered=run('render','bug-triage','--format','json');assert.equal(rendered.status,0);assert.match(JSON.parse(rendered.stdout).messages[0].content,/Node.js 24/);
});
test('CLI test status distinguishes pass, failure and invalid input',()=>{
  const answer=fixture('answer.txt','hello world'),rules=fixture('rules.json',JSON.stringify([{type:'contains',value:'hello'}]));
  assert.equal(run('test',answer,'--rules',rules).status,0);
  writeFileSync(rules,JSON.stringify([{type:'contains',value:'missing'}]));assert.equal(run('test',answer,'--rules',rules).status,1);
  writeFileSync(rules,JSON.stringify([{type:'contains',value:''}]));assert.equal(run('test',answer,'--rules',rules).status,2);
});
test('CLI reports unfilled variables and rejects unknown flags or malformed values',()=>{
  const values=fixture('values.json','{}');assert.equal(run('render','bug-triage','--vars',values).status,1);
  assert.equal(run('list','--vars',values).status,2);assert.equal(run('list','--nonsense').status,2);
  writeFileSync(values,'[]');assert.equal(run('render','bug-triage','--vars',values).status,2);
});
test('CLI inspect and diff operate on actual files',()=>{
  const a=fixture('a.txt','Return {{name}}. Missing facts stay unknown.'),b=fixture('b.txt','Return Sam. Missing facts stay unknown.');
  assert.equal(run('inspect',a).status,1);assert.equal(run('inspect',b).status,0);
  const result=run('diff',a,b);assert.equal(result.status,0);assert.match(result.stdout,/\+Return Sam/);assert.match(result.stdout,/-Return \{\{name\}\}/);
});
