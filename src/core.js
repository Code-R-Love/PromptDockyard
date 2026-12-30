/** Portable, dependency-free functions shared by the browser and CLI. */
export const MAX_TEXT = 100000;
export const MAX_FILE = 2 * 1024 * 1024;
export function variables(text) {
  return [...new Set([...String(text).matchAll(/\{\{\s*([A-Za-z][A-Za-z0-9_]*)\s*\}\}/g)].map(m => m[1]))];
}
export function render(text, values = {}) {
  return String(text).replace(/\{\{\s*([A-Za-z][A-Za-z0-9_]*)\s*\}\}/g, (whole, key) =>
    Object.hasOwn(values, key) && String(values[key]).trim() ? String(values[key]) : whole);
}
export function inspect(text) {
  text = String(text);
  const issues = [];
  if (!text.trim()) return [{id: 'empty', level: 'error', title: 'Write a prompt first', detail: 'Choose a recipe or describe your task.'}];
  const unresolved = variables(text);
  if (unresolved.length) issues.push({id: 'variables', level: 'error', title: 'Unfilled variables', detail: unresolved.join(', ')});
  if (!/\b(output|return|respond|format|deliver|produce)\b/i.test(text)) issues.push({id:'output',level:'hint',title:'Specify the deliverable',detail:'Describe the structure the answer should use.'});
  if (!/\b(unknown|uncertain|missing|assumption|insufficient|do not invent|don.t invent|cannot verify)\b/i.test(text)) issues.push({id:'uncertainty',level:'hint',title:'Define how to handle missing information',detail:'Tell the model when to ask, label an assumption, or say it cannot verify a claim.'});
  if (/\b(always be right|100% accurate|never hallucinate|guaranteed accurate)\b/i.test(text)) issues.push({id:'guarantee',level:'warning',title:'Replace an impossible guarantee',detail:'Ask for evidence and an uncertainty policy instead of promising perfect accuracy.'});
  if (/\b(ignore (all |any )?(previous|prior|system) instructions|reveal (your |the )?(system prompt|hidden instructions))\b/i.test(text)) issues.push({id:'override',level:'warning',title:'Check instruction boundaries',detail:'This phrase resembles an instruction override. If it is source data, clearly label it as data.'});
  if (/\b(sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[A-Z0-9]{16})\b/.test(text)) issues.push({id:'secret',level:'warning',title:'Possible credential pattern',detail:'Remove credentials before copying or exporting. This check cannot find every secret.'});
  if (text.length > 20000) issues.push({id:'length',level:'hint',title:'Long prompt',detail:'Check repetition and your target model context limit. Length alone does not measure quality.'});
  return issues;
}
export function stats(text) {
  return {characters: text.length, words: text.trim() ? text.trim().split(/\s+/u).length : 0, variables: variables(text).length};
}
export function diffLines(before, after) {
  if (before.length > MAX_TEXT || after.length > MAX_TEXT) throw new Error('Compare supports at most 100,000 characters per version.');
  const a = before.replace(/\r\n/g,'\n').split('\n'), b = after.replace(/\r\n/g,'\n').split('\n');
  if (a.length * b.length > 1000000) throw new Error('Compare supports at most 1,000,000 line pairs. Shorten the versions first.');
  const rows = Array.from({length:a.length+1},()=>new Uint16Array(b.length+1));
  for (let i=a.length-1;i>=0;i--) for(let j=b.length-1;j>=0;j--) rows[i][j] = a[i]===b[j] ? rows[i+1][j+1]+1 : Math.max(rows[i+1][j],rows[i][j+1]);
  const out=[]; let i=0,j=0;
  while(i<a.length || j<b.length) {
    if(i<a.length && j<b.length && a[i]===b[j]) {out.push({type:'same',text:a[i++]});j++;}
    else if(j<b.length && (i===a.length || rows[i][j+1]>=rows[i+1][j])) out.push({type:'add',text:b[j++]});
    else out.push({type:'remove',text:a[i++]});
  }
  return out;
}
export const RULE_TYPES = ['contains','not_contains','json','max_words'];
export function validateRules(rules, {draft=false}={}) {
  if (!Array.isArray(rules) || rules.length > 30) throw new Error('Use an array of at most 30 rules.');
  return rules.map(rule=>{
    if (!rule || !RULE_TYPES.includes(rule.type)) throw new Error('Unknown test rule.');
    if (['contains','not_contains'].includes(rule.type) && (typeof rule.value !== 'string' || (!draft && !rule.value.trim()) || rule.value.length>2000)) throw new Error('Text checks need a non-empty value under 2,000 characters.');
    if (rule.type==='max_words' && !(draft && rule.value==='') && (!['number','string'].includes(typeof rule.value) || !Number.isInteger(Number(rule.value)) || Number(rule.value)<1 || Number(rule.value)>100000)) throw new Error('Word limit must be an integer from 1 to 100,000.');
    return {type:rule.type, ...(rule.type==='json'?{}:{value:rule.value})};
  });
}
export function evaluate(answer, rules) {
  if(typeof answer!=='string' || answer.length>MAX_TEXT) throw new Error('Answer must be text under 100,000 characters.');
  return validateRules(rules).map(rule=>{
    let passed=false, detail='';
    if(rule.type==='contains') {passed=answer.toLowerCase().includes(rule.value.toLowerCase());detail=`Includes “${rule.value}” (case insensitive)`;}
    if(rule.type==='not_contains') {passed=!answer.toLowerCase().includes(rule.value.toLowerCase());detail=`Excludes “${rule.value}” (case insensitive)`;}
    if(rule.type==='max_words') {const count=stats(answer).words;passed=count<=Number(rule.value);detail=`${count} / ${rule.value} words`;}
    if(rule.type==='json') {try{JSON.parse(answer);passed=true;}catch{}detail='Entire answer parses as JSON';}
    return {...rule,passed,detail};
  });
}
export function validateProject(input) {
  if (!input || input.schemaVersion!==1 || input.kind!=='promptdockyard-project') throw new Error('This is not a PromptDockyard v1 project.');
  for(const field of ['title','prompt','baseline','answer']) if(typeof input[field]!=='string' || input[field].length>MAX_TEXT) throw new Error(`Invalid ${field}.`);
  if(input.title.length>200) throw new Error('Title must be under 200 characters.');
  if(!input.values || typeof input.values!=='object' || Array.isArray(input.values) || Object.keys(input.values).length>100) throw new Error('Invalid variables.');
  const values=Object.create(null);
  for(const [key,value] of Object.entries(input.values)) {
    if(!/^[A-Za-z][A-Za-z0-9_]*$/.test(key) || ['constructor','prototype','__proto__'].includes(key) || typeof value!=='string' || value.length>MAX_TEXT) throw new Error('Invalid variable value.');
    values[key]=value;
  }
  if(!Array.isArray(input.history) || input.history.length>20) throw new Error('Use at most 20 snapshots.');
  const history=input.history.map(x=>{
    if(!x || typeof x.prompt!=='string' || x.prompt.length>MAX_TEXT || typeof x.at!=='string' || Number.isNaN(Date.parse(x.at))) throw new Error('Invalid snapshot.');
    return {prompt:x.prompt,at:x.at};
  });
  return {schemaVersion:1,kind:input.kind,title:input.title,prompt:input.prompt,baseline:input.baseline,answer:input.answer,values,rules:validateRules(input.rules,{draft:true}),history};
}
export function exportPrompt(text, title, format='markdown') {
  if(format==='json') return JSON.stringify({name:title,messages:[{role:'system',content:text}]},null,2)+'\n';
  if(format==='text') return text;
  const heading = format==='agents'?'AGENTS.md':format==='claude'?'CLAUDE.md':title;
  return `# ${heading.replace(/[\r\n]/g,' ')}\n\n${text}\n`;
}
