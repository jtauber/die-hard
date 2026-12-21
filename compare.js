'use strict';
// Each dimension partitions the releases. The same model can be in e.g.
// Claude Opus under "family" and Claude 5 under "generation".
function classify({provider,id}) {
  if(provider==='Anthropic'){
    const [,line,version]=id.split('-');
    return ['Claude '+pretty(line),'Claude '+version];
  }
  if(provider==='OpenAI'){
    const named=id.match(/-(astra|luna|sol|terra)$/);
    const line=named?'GPT '+pretty(named[1]):id.startsWith('gpt-4o')?'GPT-4o':
      id.startsWith('gpt-4.1')?'GPT-4.1':'GPT-5.1–5.5';
    return [line,'GPT-'+id[4]];
  }
  if(provider==='Google'){
    if(id==='gemini-helium')return ['Gemini Helium','Gemini Helium'];
    const line=id.startsWith('gemini-4-')?'Gemini 4':id.includes('flash-lite')?
      'Gemini Flash-Lite':id.includes('flash')?'Gemini Flash':'Gemini Pro';
    return [line,'Gemini '+id[7]];
  }
  return ['Inkling','Inkling 2'];
}

function aggregate(settings){
  const rows=settings.flatMap(g=>g.rows);
  const releases=new Map();
  for(const g of settings){
    const id=g.rows[0].id;
    if(!releases.has(id))releases.set(id,[]);
    releases.get(id).push(g);
  }
  const meanOf=(xs,fn)=>xs.reduce((sum,x)=>sum+fn(x),0)/xs.length;
  const perModel=[...releases.values()].map(gs=>tally(gs.flatMap(g=>g.rows)));
  const {votes,n}=tally(rows);
  return {rows,n,votes,ids:[...releases.keys()],settings:settings.length,
    varied:settings.filter(g=>g.split>0).length,
    split:meanOf(settings,g=>g.split),
    shares:votes.map(v=>v/n),
    balanced:votes.map((_,i)=>meanOf(perModel,m=>m.votes[i]/m.n))};
}

function setupComparison(){
  const titles={provider:'Provider',family:'Model family',generation:'Generation',model:'Model',effort:'Effort'};
  const brands={OpenAI:'GPT',Anthropic:'Claude',Google:'Gemini',Ollama:'Inkling'};
  const root={name:'All models',key:'all',members:models,kind:'all'};
  const scopes=new Map([['all',root]]);
  const categories={provider:[],family:[],generation:[]};
  const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-');
  for(const m of models){
    const [family,generation]=classify(m);
    for(const [kind,name] of Object.entries({provider:brands[m.provider],family,generation})){
      const key=(kind==='generation'?'generation-':kind==='family'&&name==='Inkling'?'family-':'')+slug(name);
      if(!scopes.has(key)){
        const item={kind,name,key,members:[],provider:m.provider};
        scopes.set(key,item);categories[kind].push(item);
      }
      scopes.get(key).members.push(m);
    }
  }
  const option=(value,text)=>'<option value="'+value+'">'+safe(text)+'</option>';
  const providerName=p=>p==='Ollama'?'Local via Ollama':p;
  const fullName=g=>g.kind==='provider'?g.name+' · '+providerName(g.provider):g.name;
  // This is a shortcut to four releases, not another family in the grand total.
  const pair={key:'claude-5-6',kind:'comparison',name:'Opus & Sonnet 5.5 vs 5.6',provider:'Anthropic',
    members:['opus','sonnet'].flatMap(line=>['5-5','5-6'].map(v=>mod('claude-'+line+'-'+v)))};
  scopes.set(pair.key,pair);
  $('population').innerHTML=option('all','All models')+option(pair.key,pair.name)+Object.entries(categories).map(([k,arr])=>
    '<optgroup label="'+titles[k]+'">'+arr.map(g=>option(g.key,fullName(g))).join('')+'</optgroup>').join('');
  const settingsFor=(members,effort='')=>members.flatMap(m=>m.groups.filter(g=>!effort||g.e===effort));
  let scope=root, by='provider', effort='', equal=false, displayed=[];
  const viewsFor=g=>Object.keys(titles).filter(k=>g===root||k==='model'||k==='effort'||
    (g.kind==='provider'&&(k==='family'||k==='generation')));
  const available=g=>order.filter(e=>g.members.some(m=>m.settings[e]));
  const hashFor=(g,k=viewsFor(g)[0],e='',balanced=false)=>{
    const params=new URLSearchParams();
    if(e)params.set('effort',e);
    if(balanced)params.set('weight','model');
    return '#compare/'+g.key+(k===viewsFor(g)[0]?'':'/'+k)+(params.size?'?'+params:'');
  };

  function intro(overall){
    const link=(g,text)=>'<a class="linklike" href="'+hashFor(g,viewsFor(g)[0],effort,equal).replaceAll('&','&amp;')+'">'+text+'</a>';
    if(scope===root&&!effort){
      const example=key=>{
        const group=scopes.get(key), stats=aggregate(settingsFor(group.members));
        return percent((equal?stats.balanced:stats.shares)[0]);
      };
      return 'The “Yes” share was '+example('claude')+' for '+link(scopes.get('claude'),'Claude overall')+
        ', '+example('claude-opus')+' for '+link(scopes.get('claude-opus'),'Opus')+' and '+example('claude-sonnet')+
        ' for '+link(scopes.get('claude-sonnet'),'Sonnet')+'. '+link(pair,'Compare Opus and Sonnet 5.5 vs 5.6')+'.';
    }
    const path=[];
    if(scope!==root)path.push(link(root,root.name));
    if(scope.kind==='family'||scope.kind==='generation'||scope.kind==='comparison'){
      const parent=categories.provider.find(g=>g.provider===scope.provider);
      path.push(link(parent,parent.name));
    }
    path.push('<strong>'+safe(scope.name)+'</strong>');
    const trail=path.join(' <span aria-hidden="true">›</span> ');
    if(scope===pair){
      const [a,b,c,d]=pair.members.map(m=>percent(effort?m.groups.find(g=>g.e===effort).yes:m.yes));
      const shift=(from,to)=>from===to?'stayed at '+from:'went from '+from+' to '+to;
      return trail+'. '+(effort?'At the “'+pretty(effort)+'” setting':'Across the same five effort levels')+
        ', the “Yes” share '+shift(a,b)+' for Opus and '+shift(c,d)+' for Sonnet.';
    }
    const common=scope.members.filter(m=>m.settings.low&&m.settings.high);
    if(!effort&&common.length){
      const pct=e=>percent(aggregate(settingsFor(common,e)).shares[0]);
      const n=common.length===1?'the one model':common.length+' models';
      return trail+'. For '+n+' tested at both settings, the “Yes” share was '+pct('low')+' at low effort and '+pct('high')+' at high effort.';
    }
    return trail+'. '+count(overall.votes[0])+' of '+count(overall.n)+' replies began with “Yes”'+(effort?' at the “'+pretty(effort)+'” setting':'')+'.';
  }

  function collect(){
    const settings=settingsFor(scope.members,effort), data=[];
    function add(item,gs){
      if(!gs.length)return;
      const stats=aggregate(gs);
      const title=item.kind==='effort'?scope.name+' · '+item.name:item.name;
      const description=(item.kind==='effort'?titles.effort:effort?pretty(effort)+' effort':'All settings')+
        ' · '+stats.ids.length+(stats.ids.length===1?' model':' models')+' · '+count(stats.n)+' replies';
      data.push({...item,...stats,title,description});
    }
    add({kind:'total',name:scope.name},settings);
    if(by==='effort'){
      for(const e of available(scope))add({kind:'effort',name:pretty(e),level:e},settings.filter(g=>g.e===e));
    }else if(by==='model'){
      for(const m of scope.members)add({kind:'model',name:m.name,modelIndex:m.i},settingsFor([m],effort));
    }else{
      for(const g of categories[by]){
        const members=scope===root?g.members:g.members.filter(m=>scope.members.includes(m));
        add(g,settingsFor(members,effort));
      }
    }
    return data;
  }

  function row(g,index){
    const shares=equal?g.balanced:g.shares;
    const label=safe(g.name)+(g.kind==='provider'?' <span>· '+providerName(g.provider)+'</span>':'');
    const name=g.key?'<a href="'+hashFor(g,viewsFor(g)[0],effort,equal).replaceAll('&','&amp;')+'">'+label+' <span aria-hidden="true">›</span></a>':
      '<button data-group="'+index+'" aria-label="Read all replies for '+safe(g.title)+'">'+label+'</button>';
    const details=g.ids.length+(g.ids.length===1?' model':' models')+' · '+count(g.n)+' replies';
    const bar=shares.map((v,i)=>v?'<i class="'+symbols[i]+'" style="flex:'+v+'"></i>':'').join('');
    const values=shares.map((s,i)=>{
      const pct=percent(s), n=count(g.votes[i]);
      const tip=safe(g.title)+' · '+n+' '+labels[i]+' replies · '+pct+(equal?' with equal model weights':'');
      return '<button class="share" data-group="'+index+'" data-vote="'+i+'" title="'+tip+'" aria-label="'+tip+'" '+(g.votes[i]?'':'disabled')+'>'+
        '<span class="mini-label">'+mark(labels[i])+labels[i]+'</span><b>'+pct+'</b><small>'+n+'</small></button>';
    }).join('');
    return '<div class="comparison-row'+(index===0?' combined':'')+'">'+
      '<div class="group-name">'+name+'<small>'+details+'</small></div>'+
      '<button class="bar" data-group="'+index+'" aria-label="Read '+count(g.n)+' replies for '+safe(g.title)+'">'+bar+'</button>'+values+
      '<span class="varied"><span class="mini-label">Varied</span>'+g.varied+' / '+g.settings+'</span>'+
      '<span class="disagreement"><span class="mini-label">Disagreement</span>'+percent(g.split)+'</span></div>';
  }
  function draw(){
    const views=viewsFor(scope), levels=available(scope);
    if(!views.includes(by))by=views[0];
    if(by==='effort'||!levels.includes(effort))effort='';
    $('population').value=scope.key;
    $('dimensions').innerHTML=views.map(k=>'<button data-by="'+k+'" aria-pressed="'+(k===by)+'">'+titles[k]+'</button>').join('');
    $('effort').hidden=by==='effort';
    $('effort').innerHTML=option('','All effort levels')+levels.map(e=>option(e,pretty(e))).join('');
    $('effort').value=effort;
    displayed=collect();
    const [overall,...parts]=displayed;
    const canBalance=!effort&&new Set(scope.members.map(m=>m.groups.length)).size>1;
    if(!canBalance)equal=false;
    $('weight-control').hidden=!canBalance;
    $('balance').checked=equal;
    const same=['low','medium','high'].map(e=>parts.find(p=>p.level===e));
    const matched=by==='effort'&&same.every(p=>p&&p.ids.join()===same[0].ids.join());
    const comparison=matched?'Low, medium and high cover the same '+same[0].ids.length+(same[0].ids.length===1?' model.':' models.')+' Other levels may cover different releases.':'';
    const guide=equal?'Verdict shares give each model equal weight. Counts show actual replies.':
      comparison||'Each reply has equal weight. Select a percentage to read the replies.';
    $('compare-example').innerHTML=intro(overall);
    $('compare-info').textContent=guide;
    const head='<div class="comparison-row comparison-head"><span>'+titles[by]+'</span><span>Verdict share</span>'+
      labels.map(v=>'<span>'+mark(v)+v+'</span>').join('')+'<span>Varied</span><span>Disagreement</span></div>';
    const rows=parts.map((g,i)=>row(g,i+1)).join('');
    $('comparisons').innerHTML=head+(scope===root?rows+row(overall,0):row(overall,0)+rows);
  }

  function update(){
    draw();
    history.replaceState(null,'',hashFor(scope,by,effort,equal));
  }
  function navigate(){
    const [path,query]=location.hash.split('?');
    if(path!=='#compare'&&!path.startsWith('#compare/'))return;
    const [,key,dimension]=path.split('/'), params=new URLSearchParams(query);
    scope=scopes.get(key)||root;
    by=dimension||viewsFor(scope)[0];
    effort=params.get('effort')||'';
    equal=params.get('weight')==='model';
    draw();
    $('compare-title').focus({preventScroll:true});
    $('compare').scrollIntoView();
  }
  $('population').onchange=()=>{
    scope=scopes.get($('population').value);
    by=by==='effort'?by:viewsFor(scope)[0];
    update();
  };
  $('effort').onchange=()=>{effort=$('effort').value;update();};
  $('balance').onchange=()=>{equal=$('balance').checked;update();};
  $('dimensions').onclick=ev=>{
    const button=ev.target.closest('button');
    if(!button)return;
    by=button.dataset.by;update();
    $('dimensions').querySelector('[aria-pressed=true]').focus({preventScroll:true});
  };
  $('comparisons').onclick=ev=>{
    const button=ev.target.closest('button');
    if(!button)return;
    const {group,vote}=button.dataset, g=displayed[+group];
    if(g.kind==='model'&&vote===undefined){
      pool=null;current=models[g.modelIndex];level=effort;filter='';reader();
    }else readGroup(g,labels[+vote]);
  };
  $('group-download').onclick=()=>{
    const records=displayed.map(g=>{
      const record={scope:scope.name,group_by:by,group:g.name,is_total:g.kind==='total',effort:effort||g.level||'all',
        models:g.ids.length,settings:g.settings,replies:g.n,weight:equal?'model':'reply'};
      ['yes','it_depends','no'].forEach((key,i)=>{
        record[key]=g.votes[i];
        record[key+'_pct']=(100*g.shares[i]).toFixed(4);
        record[key+'_equal_model_pct']=(100*g.balanced[i]).toFixed(4);
      });
      return {...record,varied_settings:g.varied,disagreement_pct:(100*g.split).toFixed(4),model_ids:g.ids.join(' ')};
    });
    saveCSV('die-hard-'+scope.key+'-by-'+by+(effort?'-'+effort:'')+'.csv',Object.keys(records[0]),records);
  };
  $('compare').hidden=false;
  window.addEventListener('hashchange',navigate);
  if(location.hash==='#compare'||location.hash.startsWith('#compare/'))navigate();else draw();
}
if(completePoll)setupComparison();
