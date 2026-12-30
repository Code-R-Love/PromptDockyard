import {variables,render,inspect,stats,diffLines,evaluate,validateProject,exportPrompt,MAX_FILE} from './src/core.js';
const $=id=>document.getElementById(id);
const STORAGE='promptdockyard.workspace.v1';
let recipes=[], currentId=null, favorites=[], activeTab='build', onlyFavorites=false, report=null, saveTimer, toastTimer, offlineReady=false;
let project=blank();
function blank(){return {schemaVersion:1,kind:'promptdockyard-project',title:'Untitled prompt',prompt:'',values:{},baseline:'',answer:'',rules:[],history:[]};}
function node(tag,text,className){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el;}
function toast(message){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,4500);}
function currentText(){return render(project.prompt,project.values);}
function currentRecipe(){return recipes.find(r=>r.id===currentId);}
function invalidateReport(){report=null;$('download-report').disabled=true;$('test-results').replaceChildren();}
function persist(){
  clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>{
    try{localStorage.setItem(STORAGE,JSON.stringify({project,currentId,favorites}));$('save-status').textContent=offlineReady?'Saved locally · Offline ready':'Saved in this browser';}
    catch{$('save-status').textContent='Storage unavailable · export a backup';}
  },200);
}
function restore(){
  try{
    const raw=localStorage.getItem(STORAGE);if(!raw)return false;
    if(raw.length>MAX_FILE*2)throw new Error('Stored workspace is too large.');
    const data=JSON.parse(raw);project=validateProject(data.project);
    currentId=recipes.some(r=>r.id===data.currentId)?data.currentId:null;
    favorites=Array.isArray(data.favorites)?data.favorites.filter(id=>recipes.some(r=>r.id===id)):[];
    return true;
  }catch{toast('The saved workspace could not be read. Starting with a recipe; use an exported backup to recover.');return false;}
}
function showTab(tab,focus=false){
  activeTab=tab;
  for(const name of ['build','inspect','compare','test']){
    const selected=name===tab,button=$('tab-'+name);button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;$('panel-'+name).hidden=!selected;
  }
  if(focus)$('tab-'+tab).focus();
  if(tab==='inspect')drawInspection();
  if(tab==='compare')drawDiff();
}
function drawLibrary(){
  const term=$('search').value.trim().toLowerCase(),category=$('category').value;
  const matches=recipes.filter(r=>(category==='All'||r.category===category)&&(!onlyFavorites||favorites.includes(r.id))&&[r.title,r.description,r.category,...r.tags].join(' ').toLowerCase().includes(term));
  $('recipe-count').textContent=String(matches.length);
  $('favorites-filter').setAttribute('aria-pressed',String(onlyFavorites));
  const list=$('recipe-list');list.replaceChildren();
  for(const recipe of matches){
    const button=node('button',undefined,'recipe-card'+(recipe.id===currentId?' active':''));
    button.type='button';button.setAttribute('aria-pressed',String(recipe.id===currentId));
    button.append(node('span',recipe.category.toUpperCase()+(favorites.includes(recipe.id)?' · ★':'')),node('strong',recipe.title),node('p',recipe.description));
    button.addEventListener('click',()=>loadRecipe(recipe));list.append(button);
  }
  if(!matches.length)list.append(node('p','No matching recipes. Try another keyword or category.','empty-library'));
}
function addSnapshot(text=currentText()){
  if(!text.trim())return false;
  if(project.history.at(-1)?.prompt===text)return false;
  project.history.push({prompt:text,at:new Date().toISOString()});project.history=project.history.slice(-20);return true;
}
function loadRecipe(recipe,initial=false){
  if(!initial)addSnapshot();
  const history=project.history;
  currentId=recipe.id;project={...blank(),history,title:recipe.title,prompt:recipe.prompt,values:{...recipe.values},rules:recipe.rules.map(r=>({...r}))};
  project.baseline=currentText();invalidateReport();drawProject();showTab('build');persist();
  if(!initial)toast('Recipe loaded. Previous rendered prompt kept in snapshots.');
}
function drawHeader(){
  $('current-title').textContent=project.title||'Untitled prompt';
  $('current-category').textContent=(currentRecipe()?.category||'CUSTOM PROJECT').toUpperCase();
  $('current-description').textContent=currentRecipe()?.description||'Your own instructions, variables, and response checks.';
  $('favorite').disabled=!currentId;$('favorite').textContent=favorites.includes(currentId)?'★':'☆';
  $('favorite').setAttribute('aria-pressed',String(favorites.includes(currentId)));
}
function drawVariables(){
  const container=$('variables');container.replaceChildren();
  const keys=variables(project.prompt);
  if(!keys.length)container.append(node('p','No variables yet. Add {{name}} in the template to create an input.','muted small'));
  keys.forEach((key,index)=>{
    const row=node('div',undefined,'variable-field'),label=node('label',key),area=node('textarea');
    label.htmlFor='variable-'+index;area.id='variable-'+index;area.value=project.values[key]||'';area.maxLength=100000;area.rows=3;
    area.addEventListener('input',()=>{project.values[key]=area.value;invalidateReport();updatePreview();persist();});
    row.append(label,area);container.append(row);
  });
  $('example-values').disabled=!currentRecipe();
}
function updatePreview(){
  const text=currentText(),st=stats(text),unfilled=variables(text);
  $('preview').textContent=text||'Your rendered prompt will appear here.';
  $('prompt-stats').textContent=`${st.words} words · ${st.characters} chars`;
  $('variable-status').textContent=unfilled.length?`${unfilled.length} unfilled`:'Ready to review';
  $('variable-status').classList.toggle('warning',unfilled.length>0);
  $('issue-badge').textContent=String(inspect(text).length);
  if(activeTab==='inspect')drawInspection();if(activeTab==='compare')drawDiff();
}
function drawProject(){
  $('project-title').value=project.title;$('prompt').value=project.prompt;$('baseline').value=project.baseline;$('answer').value=project.answer;
  drawHeader();drawVariables();drawLibrary();drawRules();drawSnapshots();updatePreview();drawInspection();
}
function drawInspection(){
  const container=$('inspection');container.replaceChildren();const issues=inspect(currentText());
  if(!issues.length){const el=node('div',undefined,'issue');el.append(node('strong','No issues found by these checks'),node('p','This is not a quality score. Review the prompt and test it on your actual task.'));container.append(el);}
  for(const item of issues){const el=node('div',undefined,'issue '+item.level),heading=node('div');heading.append(node('span',item.level,'issue-type'),node('strong',item.title));el.append(heading,node('p',item.detail));container.append(el);}
  const review=$('review-questions');review.replaceChildren();
  for(const question of currentRecipe()?.review||['Is the task and deliverable clear?','Are facts separated from assumptions?','What real example would show this prompt failing?'])review.append(node('li',question));
}
function drawSnapshots(){
  const select=$('snapshot-list');select.replaceChildren(new Option('Choose a snapshot…',''));
  project.history.forEach((snapshot,index)=>select.add(new Option(`${index+1}. ${new Date(snapshot.at).toLocaleString()}`,String(index))));
}
function drawDiff(){
  const container=$('diff');container.replaceChildren();
  try{
    const lines=diffLines(project.baseline,currentText());let adds=0,removes=0;
    for(const line of lines){const row=node('div',undefined,'diff-line '+line.type),mark=line.type==='add'?'+':line.type==='remove'?'−':' ';row.append(node('span',mark),node('code',line.text||' '));row.setAttribute('aria-label',(line.type==='same'?'Unchanged':line.type==='add'?'Added':'Removed')+': '+line.text);container.append(row);if(line.type==='add')adds++;if(line.type==='remove')removes++;}
    $('diff-stats').textContent=`+${adds} / −${removes}`;
  }catch(error){container.append(node('p',error.message,'muted'));$('diff-stats').textContent='Comparison limit reached';}
}
function drawRules(){
  const container=$('rules');container.replaceChildren();
  if(!project.rules.length)container.append(node('p','No checks yet. Add a concrete condition to test.','muted small'));
  project.rules.forEach((rule,index)=>{
    const row=node('div',undefined,'rule'),select=node('select'),input=node('input'),remove=node('button','×','remove-rule');
    [['contains','Must include'],['not_contains','Must exclude'],['json','Valid JSON'],['max_words','Max. words']].forEach(([value,label])=>select.add(new Option(label,value)));
    select.value=rule.type;select.setAttribute('aria-label',`Check ${index+1} type`);
    input.type=rule.type==='max_words'?'number':'text';input.value=rule.value??'';input.placeholder=rule.type==='json'?'No value needed':'Expected value';input.disabled=rule.type==='json';input.setAttribute('aria-label',`Check ${index+1} value`);input.maxLength=2000;
    if(input.type==='number'){input.min='1';input.max='100000';input.step='1';}
    select.addEventListener('change',()=>{rule.type=select.value;rule.value=rule.type==='max_words'?200:'';if(rule.type==='json')delete rule.value;invalidateReport();drawRules();persist();});
    input.addEventListener('input',()=>{rule.value=input.value;invalidateReport();persist();});
    remove.type='button';remove.setAttribute('aria-label',`Remove check ${index+1}`);remove.addEventListener('click',()=>{project.rules.splice(index,1);invalidateReport();drawRules();persist();});
    row.append(select,input,remove);container.append(row);
  });
  $('add-rule').disabled=project.rules.length>=30;
}
function download(filename,text,type='text/plain'){
  const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function filename(){return (project.title||'prompt').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').slice(0,70)||'prompt';}
function runChecks(){
  invalidateReport();const container=$('test-results');
  try{
    if(!project.answer.trim())throw new Error('Paste a response before running checks.');
    if(!project.rules.length)throw new Error('Add at least one check.');
    const results=evaluate(project.answer,project.rules),passed=results.filter(r=>r.passed).length;
    report={schemaVersion:1,kind:'promptdockyard-report',generatedAt:new Date().toISOString(),projectTitle:project.title,prompt:currentText(),answer:project.answer,results,passed,total:results.length,note:'Deterministic text and format checks only. Not a factual-accuracy or model-quality benchmark.'};
    const summary=node('div',undefined,'test-summary');summary.append(node('strong',`${passed} of ${results.length} checks passed`),node('p','Passing these checks does not establish factual accuracy, safety, or usefulness. Review the answer yourself.'));container.append(summary);
    for(const result of results){const row=node('div',undefined,'test-result');row.append(node('strong',result.passed?'PASS':'FAIL',result.passed?'passed':'failed'),node('span',result.detail));container.append(row);}
    $('download-report').disabled=false;
  }catch(error){const el=node('div',error.message,'error-box');container.append(el);}
}
function bind(){
  $('search').addEventListener('input',drawLibrary);$('category').addEventListener('change',drawLibrary);
  $('favorites-filter').addEventListener('click',()=>{onlyFavorites=!onlyFavorites;drawLibrary();});
  $('favorite').addEventListener('click',()=>{if(!currentId)return;favorites=favorites.includes(currentId)?favorites.filter(id=>id!==currentId):[...favorites,currentId];drawHeader();drawLibrary();persist();});
  $('new-prompt').addEventListener('click',()=>{addSnapshot();const history=project.history;project={...blank(),history};currentId=null;invalidateReport();drawProject();showTab('build');persist();toast('Blank prompt ready. Previous rendered prompt kept in snapshots.');});
  for(const button of document.querySelectorAll('[data-tab]')){
    button.addEventListener('click',()=>showTab(button.dataset.tab));
    button.addEventListener('keydown',event=>{
      const names=['build','inspect','compare','test'];let i=names.indexOf(activeTab);
      if(event.key==='ArrowRight')i=(i+1)%4;else if(event.key==='ArrowLeft')i=(i+3)%4;else if(event.key==='Home')i=0;else if(event.key==='End')i=3;else return;
      event.preventDefault();showTab(names[i],true);
    });
  }
  $('project-title').addEventListener('input',()=>{project.title=$('project-title').value;drawHeader();invalidateReport();persist();});
  $('prompt').addEventListener('input',()=>{project.prompt=$('prompt').value;const keys=variables(project.prompt);if(keys.join('|')!==[...$('variables').querySelectorAll('label')].map(el=>el.textContent).join('|'))drawVariables();invalidateReport();updatePreview();persist();});
  $('example-values').addEventListener('click',()=>{if(!currentRecipe())return;project.values={...currentRecipe().values};drawVariables();invalidateReport();updatePreview();persist();toast('Sample values loaded.');});
  $('copy-prompt').addEventListener('click',async()=>{
    if(!currentText().trim())return toast('Write a prompt first.');
    try{await navigator.clipboard.writeText(currentText());toast(variables(currentText()).length?'Copied with unfilled variables. Review before using.':'Prompt copied.');}
    catch{toast('Clipboard unavailable. Select text in the preview or use Download.');}
  });
  $('download-prompt').addEventListener('click',()=>{
    if(!currentText().trim())return toast('Write a prompt first.');
    const format=$('export-format').value,names={agents:'AGENTS.md',claude:'CLAUDE.md',markdown:filename()+'.md',text:filename()+'.txt',json:filename()+'.json'};
    download(names[format],exportPrompt(currentText(),project.title,format),format==='json'?'application/json':'text/plain');toast('Prompt downloaded. Review it before reuse.');
  });
  $('snapshot').addEventListener('click',()=>{const added=addSnapshot();drawSnapshots();persist();toast(added?'Rendered prompt saved as a snapshot.':'No new prompt text to snapshot.');});
  $('baseline').addEventListener('input',()=>{project.baseline=$('baseline').value;drawDiff();persist();});
  $('use-current-baseline').addEventListener('click',()=>{project.baseline=currentText();$('baseline').value=project.baseline;drawDiff();persist();toast('Current rendered prompt set as baseline.');});
  $('snapshot-list').addEventListener('change',()=>{const value=$('snapshot-list').value;if(value==='')return;const snapshot=project.history[Number(value)];if(!snapshot)return;project.baseline=snapshot.prompt;$('baseline').value=project.baseline;drawDiff();persist();});
  $('answer').addEventListener('input',()=>{project.answer=$('answer').value;invalidateReport();persist();});
  $('add-rule').addEventListener('click',()=>{if(project.rules.length>=30)return;project.rules.push({type:'contains',value:''});invalidateReport();drawRules();persist();});
  $('run-tests').addEventListener('click',runChecks);
  $('download-report').addEventListener('click',()=>{if(report)download(filename()+'-report.json',JSON.stringify(report,null,2)+'\n','application/json');});
  $('export-project').addEventListener('click',()=>{
    try{const checked=validateProject(project),json=JSON.stringify(checked,null,2)+'\n';if(new Blob([json]).size>MAX_FILE)throw new Error('This project is larger than the 2 MB import limit. Shorten snapshots or text before export.');download(filename()+'.project.json',json,'application/json');toast('Project exported, including prompt, inputs, response, and snapshots.');}
    catch(error){toast(error.message);}
  });
  $('import-project').addEventListener('click',()=>$('import-file').click());
  $('import-file').addEventListener('change',async()=>{
    const file=$('import-file').files[0];if(!file)return;
    try{
      if(file.size>MAX_FILE)throw new Error('Project file exceeds the 2 MB limit.');
      const checked=validateProject(JSON.parse(await file.text()));
      project=checked;currentId=null;invalidateReport();drawProject();showTab('build');persist();toast('Project imported. Recipe-specific review questions reset to general checks.');
    }catch(error){toast('Import rejected; current draft preserved. '+error.message);}
    finally{$('import-file').value='';}
  });
}
async function init(){
  try{
    const response=await fetch('./data/recipes.json');if(!response.ok)throw new Error('Recipe library could not be loaded.');recipes=await response.json();
    for(const category of [...new Set(recipes.map(r=>r.category))].sort())$('category').add(new Option(category,category));
    bind();if(!restore())loadRecipe(recipes[0],true);else{drawProject();persist();}
    const recipeId=new URL(location.href).searchParams.get('recipe');
    if(recipeId){const recipe=recipes.find(r=>r.id===recipeId);if(recipe)loadRecipe(recipe);}
    if('serviceWorker' in navigator){
      navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{offlineReady=true;persist();}).catch(()=>{$('save-status').textContent='Local draft · offline cache unavailable';});
    }
  }catch(error){$('load-error').hidden=false;$('load-error').textContent=`${error.message} Run this app through a web server (npm start), or reload when online.`;$('save-status').textContent='App could not start';}
}
init();
