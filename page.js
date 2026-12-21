'use strict';
const $=id=>document.getElementById(id);
const labels=['Yes','It depends','No'], symbols=['y','d','n'];
const order=['default','off','on','none','minimal','low','medium','high','xhigh','max'];
const names={off:'Thinking off',on:'Thinking on',xhigh:'XHigh'};
const pretty=e=>names[e]||e[0].toUpperCase()+e.slice(1);
const count=n=>n.toLocaleString('en-US');
const percent=new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:1}).format;
const mark=v=>'<i aria-hidden="true" class="'+symbols[labels.indexOf(v)]+'"></i>';
const byName=(a,b)=>a.name.localeCompare(b.name,'en',{numeric:true});
const safe=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function tally(rows){
  const n=rows.length, votes=labels.map(v=>rows.filter(r=>r.verdict===v).length);
  // Probability that two distinct replies sampled from this group disagree.
  const split=n<2?0:votes.reduce((s,v)=>s+v*(n-v),0)/(n*(n-1));
  return {n,votes,yes:votes[0]/n,depends:votes[1]/n,no:votes[2]/n,split};
}
const models=window.ballots.map((m,i)=>{
  const groups=order.filter(e=>m.settings[e]).map(e=>{
    const rows=m.settings[e].map(r=>({...r,effort:e,model:m.name,id:m.id,provider:m.provider}));
    return {e,rows,...tally(rows)};
  });
  const shares=groups.map(g=>g.yes);
  const rows=groups.flatMap(g=>g.rows);
  const gap=groups.length>1?Math.max(...shares)-Math.min(...shares):-1;
  return {...m,i,groups,rows,...tally(rows),range:gap,split:groups.reduce((s,g)=>s+g.split,0)/groups.length};
});
const all=models.flatMap(m=>m.rows), groups=models.flatMap(m=>m.groups);
const total=tally(all), mixed=groups.filter(g=>g.split>0).length;
const mod=id=>models.find(m=>m.id===id);
const mainLevels=['low','medium','high','xhigh','max'].filter(e=>groups.some(g=>g.e===e));
const subset=(list,v)=>v?list.filter(r=>r.verdict===v):list;
const sortedList=(list,key)=>list.sort((a,b)=>{
  if(key==='provider')return a.provider.localeCompare(b.provider)||byName(a,b);
  if(key==='name')return byName(a,b);
  return (b[key]-a[key])||(key==='range'?b.split-a.split:0)||byName(a,b);
});
const sortInfo={
  range:'Gap is the difference in percentage points (pp) between a model’s highest and lowest “Yes” shares.',
  split:'Split is the percentage of pairs of rounds that gave different verdicts at the same setting, averaged across settings.',
  yes:'Ranked by the share of all replies for each model that began with “Yes”.',
  depends:'Ranked by the share of all replies for each model that began with “It depends”.',
  no:'Ranked by the share of all replies for each model that began with “No”.',
  name:'Models in alphabetical order. Dated snapshots of the same model appear separately.',
  provider:'Models grouped by provider, then ordered alphabetically.'
};
function summary(){
  $('totals').textContent=count(all.length)+' replies from '+models.length+' models';
  $('votes').innerHTML=labels.map((v,i)=>{
    const pct=percent(total.votes[i]/all.length);
    return '<button class="vote" data-verdict="'+i+'" aria-label="Read all '+count(total.votes[i])+' '+v+' replies, '+pct+'"><strong>'+pct.slice(0,-1)+'<small>%</small></strong><span>'+mark(v)+v+'</span><em>'+count(total.votes[i])+'</em></button>';
  }).join('');
  $('bar').innerHTML=labels.map((v,i)=>'<i class="'+symbols[i]+'" style="flex:'+total.votes[i]+'"></i>').join('');
  const no=all.filter(r=>r.verdict==='No');
  const sole=[...new Set(no.map(r=>r.model))];
  $('lead').innerHTML='Only <button class="linklike" data-verdict="2">'+count(no.length)+' replies said “No”</button>'+(sole.length===1?', all from '+safe(sole[0]):'')+'. In <b>'+mixed+' of '+groups.length+'</b> model and effort combinations, the verdict varied across rounds.';
  const examples=[mod('gemini-4-carbon'),mod('claude-haiku-5-5')];
  const link=m=>'<button class="linklike" data-model="'+m.i+'">'+safe(m.name)+'</button>';
  const y=(m,e)=>m.groups.find(g=>g.e===e).votes[0];
  const [a,b]=examples;
  $('example').innerHTML=link(a)+' said “Yes” '+y(a,'low')+' times out of 20 at low effort and never at high effort. '+link(b)+' went from '+y(b,'low')+' to '+y(b,'high')+'.';
  $('collection').textContent='Of 61 releases we tried, '+models.length+' answered. We collected '+count(all.length)+' complete replies across '+groups.length+' combinations of model and setting. We tested the common effort levels first, then added further settings where available. After the initial poll we ran Claude Opus 5.6 and Sonnet 5.6 together at all five effort levels. We retried interrupted requests and raised the output limit for cut-off answers. We excluded incomplete attempts and unsupported settings.';
  $('matrix').style.setProperty('--cols',mainLevels.length+1);
}
function cell(m,g){
  const lookup=new Map(g.rows.map(r=>[r.round,r.verdict]));
  const dots=Array.from({length:20},(_,i)=>lookup.has(i+1)?mark(lookup.get(i+1)):'<i class="empty"></i>').join('');
  const text=m.name+', '+pretty(g.e)+' · '+g.votes.map((num,i)=>num+' '+labels[i]).join(', ')+' · '+percent(g.split)+' disagreement';
  const other=!mainLevels.includes(g.e);
  return '<button class="setting" data-model="'+m.i+'" data-level="'+g.e+'" title="'+safe(text)+'" aria-label="Read replies for '+safe(text)+'">'+
    '<span class="tag">'+pretty(g.e)+'</span><span class="dots" aria-hidden="true">'+dots+'</span>'+
    '<span class="stat">'+(other?'<span class="other">'+pretty(g.e)+' · </span>':'')+g.votes[0]+'/'+g.n+' yes</span></button>';
}
function render(){
  const q=$('search').value.trim().toLowerCase(), p=$('provider').value, key=$('order').value;
  const list=sortedList(models.filter(m=>(!p||m.provider===p)&&(m.name+' '+m.id+' '+m.provider).toLowerCase().includes(q)),key);
  $('sorting').textContent=sortInfo[key];
  $('showing').textContent=list.length+' of '+models.length+' models';
  const last={range:'Gap',split:'Split',no:'No %',depends:'Dep. %'}[key]||'Yes %';
  const head='<div class="columns" aria-hidden="true"><span>Model</span><span>Other</span>'+mainLevels.map(e=>'<span>'+pretty(e)+'</span>').join('')+'<span>'+last+'</span></div>';
  $('matrix').innerHTML=head+list.map(m=>{
    const other=m.groups.filter(g=>!mainLevels.includes(g.e));
    const cells=[other,...mainLevels.map(e=>m.groups.filter(g=>g.e===e))].map(gs=>{
      if(!gs.length)return '<span class="na" aria-hidden="true">–</span>';
      const content=gs.map(g=>cell(m,g)).join('');
      return gs.length===1?content:'<div class="pair">'+content+'</div>';
    }).join('');
    const metric=['range','split','no','depends'].includes(key)?key:'yes';
    const title={range:'Effort gap',split:'Disagreement',no:'No overall',depends:'It depends overall',yes:'Yes overall'}[metric];
    const value=metric==='range'?(m.range<0?'–':Math.round(100*m.range)+'<span class="unit"> pp</span>'):percent(m[metric]);
    return '<div class="model"><button class="identity" data-model="'+m.i+'" title="'+safe(m.id)+'">'+safe(m.name)+'<small>'+m.provider+' · '+m.n+' replies</small></button>'+cells+
    '<button data-model="'+m.i+'" class="overall" title="'+title+' · '+percent(m.yes)+' yes overall" aria-label="See all '+m.n+' replies for '+safe(m.name)+', '+title+' '+value.replace(/<[^>]*>/g,'')+'">'+value+'<small>'+title+'</small></button></div>';
  }).join('')+(list.length?'':'<p class="noresults">No models match these filters. <button class="linklike" data-reset>Clear filters</button></p>');
}
function reset(){
  $('search').value=''; $('provider').value=''; $('order').value='range';render();
}
let current=null,level='',filter='',pool=null;
function readGroup(group,verdict=''){
  current=null;level='';filter=verdict;pool=group;
  reader();
}
function reader(noFocus=false){
  const m=current, rows=m?(level?m.groups.find(g=>g.e===level).rows:m.rows):pool?.rows||all;
  const t=tally(rows), shown=subset(rows,filter);
  $('subtitle').textContent=m?m.id:pool?.description||'All settings · '+models.length+' models';
  $('reader-title').textContent=m?m.name:pool?.title||'All models';
  $('tabs').innerHTML=m?['',...m.groups.map(g=>g.e)].map(e=>'<button data-tab="'+e+'" aria-pressed="'+(e===level)+'">'+(e?pretty(e):'All settings')+'</button>').join(''):'';
  $('options').innerHTML=['',...labels].map((v,i)=>{
    const n=i?t.votes[i-1]:rows.length;
    return '<button data-filter="'+i+'" aria-pressed="'+(v===filter)+'" '+(n?'':'disabled')+'>'+(v?mark(v)+v:'All')+' '+count(n)+'</button>';
  }).join('');
  const size=new Set(shown.map(r=>r.id+'/'+r.effort)).size;
  $('breakdown').textContent=level?'Pairs of rounds disagreed '+percent(t.split)+' of the time.':count(shown.length)+' '+(shown.length===1?'reply':'replies')+' across '+size+(size===1?' setting.':' settings.');
  let html='';
  shown.forEach(r=>{
    const desc=(m?'':r.model+' · ')+pretty(r.effort)+' · Round '+r.round;
    html+='<article><small>'+mark(r.verdict)+safe(desc)+'</small><p>'+safe(r.reply).replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>').replace(/\*([^*\n]+)\*/g,'<i>$1</i>')+'</p></article>';
  });
  $('quotes').innerHTML=html;
  $('quotes').scrollTop=0;
  if(!$('reader').open)$('reader').showModal();
  if(!noFocus)$('close').focus({preventScroll:true});
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');
  if(!b)return;
  const d=b.dataset;
  if('verdict' in d)readGroup(null,labels[+d.verdict]);
  if('model' in d){pool=null;current=models[+d.model];level=d.level||'';filter='';reader();}
  if('tab' in d){level=d.tab;filter='';reader(true);$('tabs').querySelector('[aria-pressed=true]').focus({preventScroll:true});}
  if('filter' in d){filter=labels[+d.filter-1]||'';reader(true);$('options').querySelector('[aria-pressed=true]').focus({preventScroll:true});}
  if('reset' in d)reset();
});
$('close').onclick=()=>$('reader').close();
$('reader').onclick=e=>{if(e.target===$('reader')){
  const b=e.target.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close();
}};
$('search').addEventListener('input',render);
$('provider').addEventListener('change',render);
$('order').addEventListener('change',render);
$('reset').onclick=reset;
function saveCSV(filename,keys,rows){
  const quote=s=>'"'+String(s).replaceAll('"','""')+'"';
  const csv=[keys.join(','),...rows.map(row=>keys.map(k=>quote(row[k])).join(','))].join('\r\n')+'\r\n';
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
$('download').onclick=()=>saveCSV('die-hard-replies.csv',['provider','id','model','effort','round','verdict','reply'],all);
const completePoll=models.length===48&&groups.length===203&&all.length===4060&&
  groups.every(g=>g.n===20)&&['claude-opus-5-6','claude-sonnet-5-6'].every(id=>mod(id)?.groups.length===5);
if(!completePoll){
  $('totals').textContent='Some replies could not load. Please reload this page.';
  $('download').disabled=true;
}else{summary();render();}
