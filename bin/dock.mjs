#!/usr/bin/env node
import {readFile,stat} from 'node:fs/promises';
import {render,inspect,diffLines,evaluate,exportPrompt,MAX_FILE,MAX_TEXT} from '../src/core.js';
const HELP=`PromptDockyard 1.0.0 — build, inspect, and test reusable AI instructions

  node bin/dock.mjs list [--json]
  node bin/dock.mjs render <recipe-id> [--vars inputs.json] [--format text|markdown|agents|claude|json]
  node bin/dock.mjs inspect <prompt.txt> [--json]
  node bin/dock.mjs diff <before.txt> <after.txt>
  node bin/dock.mjs test <answer.txt> --rules rules.json [--json]

No model calls. Inspect uses heuristics. Test checks text/format, not truth.
Render uses recipe sample inputs unless you supply --vars; supplied inputs replace samples.
Exit codes: 0 success, 1 failed response checks or inspection errors, 2 invalid input.
`;
async function read(path){if((await stat(path)).size>MAX_FILE)throw new Error('File exceeds 2 MB.');return readFile(path,'utf8');}
async function textFile(path){const text=await read(path);if(text.length>MAX_TEXT)throw new Error('Text exceeds 100,000 characters.');return text;}
try{
  const args=process.argv.slice(2),command=args.shift();
  if(!command || command==='help' || command==='--help'){console.log(HELP);process.exit(0);}
  const positional=[],flags={};
  for(let i=0;i<args.length;i++){
    const arg=args[i];
    if(arg==='--json')flags.json=true;
    else if(['--vars','--format','--rules'].includes(arg)){if(!args[i+1] || args[i+1].startsWith('--'))throw new Error(`${arg} needs a value.`);flags[arg.slice(2)]=args[++i];}
    else if(arg.startsWith('--'))throw new Error(`Unknown flag: ${arg}`);else positional.push(arg);
  }
  const allowed={list:['json'],render:['vars','format'],inspect:['json'],diff:[],test:['rules','json']}[command];
  if(!allowed)throw new Error(`Unknown command: ${command}`);
  for(const flag of Object.keys(flags))if(!allowed.includes(flag))throw new Error(`--${flag} is not supported for ${command}.`);
  const arity={list:0,render:1,inspect:1,diff:2,test:1}[command];
  if(positional.length!==arity)throw new Error(`${command} needs ${arity} positional argument(s). See --help.`);
  if(command==='list' || command==='render'){
    const recipes=JSON.parse(await readFile(new URL('../data/recipes.json',import.meta.url),'utf8'));
    if(command==='list')console.log(flags.json?JSON.stringify(recipes.map(({id,title,category})=>({id,title,category})),null,2):recipes.map(r=>`${r.id.padEnd(21)} ${r.category.padEnd(12)} ${r.title}`).join('\n'));
    else{
      const recipe=recipes.find(r=>r.id===positional[0]);if(!recipe)throw new Error('Unknown recipe. Use list to see recipe IDs.');
      const values=flags.vars?JSON.parse(await read(flags.vars)):recipe.values;
      if(!values || typeof values!=='object' || Array.isArray(values) || Object.values(values).some(v=>typeof v!=='string'))throw new Error('Variables must be a JSON object of string values.');
      const format=flags.format||'text';if(!['text','markdown','agents','claude','json'].includes(format))throw new Error('Unknown export format.');
      const text=render(recipe.prompt,values);console.log(exportPrompt(text,recipe.title,format));
      if(inspect(text).some(x=>x.level==='error')){console.error('Unfilled variables remain.');process.exitCode=1;}
    }
  }
  if(command==='inspect'){
    const results=inspect(await textFile(positional[0]));console.log(flags.json?JSON.stringify(results,null,2):(results.map(r=>`${r.level.toUpperCase()} ${r.title}: ${r.detail}`).join('\n')||'No issues found by these heuristics. Review and test the prompt.'));
    if(results.some(r=>r.level==='error'))process.exitCode=1;
  }
  if(command==='diff'){
    const lines=diffLines(await textFile(positional[0]),await textFile(positional[1]));console.log(lines.map(r=>(r.type==='add'?'+':r.type==='remove'?'-':' ')+r.text).join('\n'));
  }
  if(command==='test'){
    if(!flags.rules)throw new Error('test requires --rules rules.json.');
    const answer=await textFile(positional[0]);if(!answer.trim())throw new Error('Answer must not be empty.');
    const rules=JSON.parse(await read(flags.rules));if(!rules.length)throw new Error('Add at least one check.');
    const results=evaluate(answer,rules),passed=results.filter(r=>r.passed).length;
    console.log(flags.json?JSON.stringify({passed,total:results.length,results,note:'Text and format checks only; not a factual-accuracy benchmark.'},null,2):results.map(r=>`${r.passed?'PASS':'FAIL'} ${r.detail}`).join('\n')+`\n${passed}/${results.length} checks passed. Text and format only; not proof of accuracy.`);
    if(passed!==results.length)process.exitCode=1;
  }
}catch(error){console.error(`PromptDockyard: ${error.message}`);process.exitCode=2;}
