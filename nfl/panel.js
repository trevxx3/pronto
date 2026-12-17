// El Comité, el simulador individual y la banca siguen en index.html.
window.ProBotNFL=(()=>{
let currentProps=[],ready=false,loading=null;
function filter(v){if(clubs.includes(v)){rrTeam=v;rrPos='Todos'}else rrPos=v;rrDraw()}
function openProp(id){
 state.selectedPickId=id;state.radarFilter='all';
 updateFilterPills('.rf-btn','rf','all');
 setView('radar');window.scrollTo(0,0);
}
    const rrData=[[[5,12],[4,80],[7,82],[6,70],[6,24],[8,69],[10,88],[7,58],[9,74],[3,34],[8,55],[5,58],[4,20]],[[205,34],[287,22],[297,27],[218,29],[189,29],[264,29],[288,39],[232,25],[389,28],[255,26],null,[308,34],[217,28]],[[10,68],[10,23],[15,75],[15,52],[11,68],[16,64],[7,39],[18,68],[13,62],[12,49],[13,55],[15,95],[16,69]],[[18,0],[14,2],[20,1],[20,1],[14,1],[26,2],[14,1],[21,2],[17,3],[15,1],[19,1],[23,1],[20,0]],[[209,27],[192,27],[226,34],[189,31],[121,23],[204,37],[257,31],[193,23],[129,18],[131,21],null,[189,28],[272,26]],[[12,43],[23,94],[15,56],[9,45],[14,33],[7,18],[9,20],[13,60],[22,105],[14,89],[22,100],[16,49],[16,52]],[[7,82],[3,35],[5,66],[2,0],null,[1,17],[6,86],null,null,[8,37],[6,38],[9,112],[7,60]]],rrGames=[["1LA","2MIA","3ARI","4DEN","5SEA","6WAS","7ATL","9LV","10DAL","11MIN","12SEA","13NYG","14LA"],["1ARI","2LV","3BUF","4SEA","5DEN","6KC","8LA","9HOU","10BAL","11NYJ","12NE","13TB","14LV"]],rrId=id=>document.getElementById(id);let rrTeam='SF',rrPos='Todos';
function rrHistory(p){
 const i=Number(p.id.slice(-1))-1;
 const arr=rrData[i];
 const k=[1,0,1,1,0,1,1][i];
 const u=[0,1,0,0,1,0,0][i];
 const unit=['yd recibidas','yd de pase','yd terrestres','TD totales','yd de pase','yd terrestres','yd recibidas'][i];
 const useLabel=['targets','intentos','acarreos','toques (acar+tgt)','intentos','acarreos','targets'][i];
 const notes=[
  'Total de pase del equipo incluye a todos los receptores. Muestra completa 13/13 juegos.',
  'Pase bruto antes de descontar capturas. Semana 12 sin registro (excluida de la media, n=12).',
  'Producción terrestre del equipo incluye otros corredores (K.Black 100 acar.) y QB.',
  'Cobertura completa para Anytime TD: suma TD por carrera (11) y por recepción (5) en 13/13 juegos.',
  'Pase bruto antes de descontar capturas. Semana 12 sin registro (excluida de la media, n=12).',
  'Muestra completa 13/13 juegos. RB Kimani Vidal listado OUT (rodilla) para Semana 15.',
  'Tres partidos sin targets registrados quedan fuera de la media (n=10).'
 ][i];
 const vs=rrGames[+(p.team==='LAC')];
 const rows=arr.filter(Boolean);
 const mean=j=>(rows.reduce((a,v)=>a+v[j],0)/rows.length).toFixed(1);
 const max=Math.max(1,...rows.map(v=>v[k]));
 return '<small>'+p.team+' · '+p.pos+' / '+unit+'</small><strong>'+p.player+'</strong><p style="color:#77ebcb;margin:8px 0">'+mean(k)+' '+unit+' por juego · '+mean(u)+' '+useLabel+'</p><small>'+notes+'</small><details><summary>Ver antecedentes S1–14 · '+rows.length+' de 13 juegos</summary><small>Semana y rival · '+unit+' / '+useLabel+' (sin líneas de apuesta)</small>'+arr.map((v,j)=>'<div style="display:grid;grid-template-columns:62px 1fr 86px;align-items:center;gap:8px;margin:5px 0"><span>'+vs[j]+'</span><div style="background:#213047"><div style="height:7px;background:#69c7ff;width:'+(v?v[k]/max*100:0)+'%"></div></div><span>'+(v?v[k]+' / '+v[u]:'Sin dato')+'</span></div>').join('')+'</details>';
}
function rrDraw(){
 positions14();
 let t=rrTeam==='SF',m=t?[[259.92,8,237.77,16],[138.0,4,119.92,18],[1.31,4,1.31,27]]:[[193.54,28,236.54,15],[119.46,13,85.77,2],[0.77,22,0.46,1]];
 rrId('rrTabs').innerHTML=['SF','LAC','Todos','QB','RB','WR','TE'].map((v,i)=>(i===2?' <span style="margin:8px"> / </span>':'')+'<button aria-pressed="'+(v===rrTeam||v===rrPos)+'" onclick="ProBotNFL.filter(this.textContent)">'+v+'</button>').join('');
 rrId('rrGrid').innerHTML='<div><b>Contexto equipo · 13 juegos (S1–14)</b><b>'+rrTeam+' produce</b><b>'+(t?'LAC':'SF')+' permite</b></div>'+m.map(([a,b,c,d],i)=>'<div><span>'+['Yd brutas de pase','Yd terrestres','TD terrestres'][i]+'</span><b style="color:'+(b<=10?'#5dcaff':'inherit')+'">'+a.toFixed(2)+' · #'+b+'</b><b style="color:'+(d<=10?'#ff899b':d>=23?'#72eac9':'inherit')+'">'+(d<=10?'■ ':d>=23?'● ':'')+c.toFixed(2)+' · #'+d+'</b></div>').join('')+'<small>Por juego (totales de equipo, contexto general) · Azul top 10 ataque · ■ 10 que menos permiten · ● 10 que más permiten · #1 defensa concede menos entre 32</small>';
 rrId('rrCards').innerHTML=currentProps.filter(p=>p.team===rrTeam&&(rrPos==='Todos'||rrPos===p.pos)).map(p=>'<article>'+rrHistory(p)+'<button style="margin-top:14px" data-go="'+p.id+'">Abrir Comité 4R 10K →</button></article>').join('')||'Sin props de esta posición en el equipo seleccionado.';
 rrId('rrCards').querySelectorAll('button').forEach(b=>b.onclick=()=>{openProp(b.dataset.go);window.scrollTo(0,0)});
}
    const clubs=['SF','LAC'],GP15=13,N14=10000, by=id=>document.getElementById(id), avg14=a=>a.reduce((s,x)=>s+x,0)/a.length,fmt14=x=>x.toFixed(1);
let db14,box14,sim14,history14,seed14=202615,series14;
function prepare14(){
 const {drives,names,plays}=db14;
 const cat=d=>({'Touchdown':'TD','Field goal':'FG','Opp touchdown':'RET','Safety':'SAF','Turnover':'TO','Turnover on downs':'4º','Missed field goal':'FG fallado','End of half':'Fin'}[d[4]]||'Punt');
 const pools=drives.filter(d=>d[4]!=='Opp touchdown'||d[6].length);
 const starters=names.map((n,i)=>i).filter(i=>clubs.includes(names[i][0])&&['QB','WR','RB','TE'].includes(names[i][2]));
 const propSpec=[['G.Kittle',0,6],['B.Purdy',0,1],['C.McCaffrey',0,3],['C.McCaffrey',0,7],['J.Herbert',1,1],['O.Hampton',1,3],['L.McConkey',1,6]];
 const propIds=propSpec.map(([x,ci])=>names.findIndex(n=>n[1]===x&&n[0]===clubs[ci]));
 if(propIds.includes(-1))throw Error('Falta un jugador en la muestra nflverse');
 const stat=propSpec.map(x=>x[2]);
 const sign=v=>v>=7?1:v<=-7?-1:0;
 const plans=clubs.map((c,i)=>{
  const off=pools.filter(d=>d[0]===c),def=pools.filter(d=>d[1]===clubs[1-i]);
  return [-1,0,1].map(s=>[false,true].map(late=>{
    const weighted=rows=>rows.flatMap(d=>Array(1+(sign(d[3])===s?(late&&d[2]===4?3:1):0)).fill(d));
    const a=weighted(off),b=weighted(def),groups={};
    for(const d of a)(groups[cat(d)]??=[]).push(d);
    return {a,b,groups}
  }))
 });
 function simulate(seed){
 let r=seed>>>0;const rand=()=>{r=(Math.imul(r,1664525)+1013904223)>>>0;return r/4294967296},pick=a=>a[Math.floor(rand()*a.length)];
 sim14=[];box14=starters.map(i=>({i,n:names[i],stats:Array(8).fill(0)}));history14=[];series14=propIds.map(()=>[]);
 const counters=names.map(()=>new Int32Array(8));
 for(let g=0;g<N14;g++){
  for(const i of starters)counters[i].fill(0);
  const score=[0,0],log=[],first=rand()<.5?0:1;
  let ot=false,num=0;
  for(let half=0;half<3;half++){
   if(half===2){if(score[0]!==score[1])break;ot=true}
   let t=ot?(rand()<.5?0:1):first^half,clock=ot?600:1800,count=0;
   while(clock>0){
    const q=ot?5:half*2+(clock>900?1:2),delta=score[t]-score[1-t];
    const {a,b,groups}=plans[t][sign(delta)+1][+(q>=4)];
    let sample=pick(rand()<.5?a:b),k=cat(sample);
    if(k==='Fin'&&(clock>120||ot)){sample=pick(a.filter(d=>cat(d)!=='Fin'));k=cat(sample)}
    const d=pick(groups[k]||groups.TO||groups.Punt);
    const duration=Math.max(12,d[5]),full=duration<=clock,fraction=Math.min(1,clock/duration);
    const ids=d[6],take=Math.floor(ids.length*fraction);
    for(let j=0;j<take;j++){
     const p=plays[ids[j]],qb=counters[p[9]],rb=counters[p[10]],wr=counters[p[11]];
     if(qb){qb[0]+=p[23]-p[18];qb[1]+=p[12]}
     if(rb){rb[2]++;rb[3]+=p[13];rb[7]+=p[17]}
     if(wr){wr[4]++;wr[5]+=p[15];wr[6]+=p[14];wr[7]+=p[16]}
    }
    clock=Math.max(0,clock-duration);num++;count++;
    if(!full)k='Fin';
    if(k==='Fin')clock=0;
    if(k==='TD')score[t]+=6+(ot&&count>=2&&delta+6>0?0:d[7]);
    if(k==='FG')score[t]+=3;
    if(k==='RET')score[1-t]+=ot?6:7;
    if(k==='SAF')score[1-t]+=2;
    if(g<100)log.push([q,clubs[t],k,score.join(' – '),take]);
    if(ot&&(count>=2||k==='RET'||k==='SAF')&&score[0]!==score[1])break;
    if(k!=='RET')t=1-t;
   }
  }
  if(g<100)history14.push(log);
  for(const x of box14)for(let j=0;j<8;j++)x.stats[j]+=counters[x.i][j];
  propIds.forEach((id,j)=>series14[j].push(counters[id][stat[j]]));
  sim14.push([...score,score[0]-score[1],score[0]+score[1],ot,num]);
 }
 for(const x of box14)x.stats=x.stats.map(v=>v/N14);
 }
 return simulate
}
const table14=(head,rows)=>'<div style="overflow:auto"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
function positions14(){
 if(!db14)return;
 const labels={pass:'Yd pase',ptd:'TD pase',rush:'Yd carrera',rtd:'TD carrera',att:'Acarreos',target:'Targets',catch:'Recepciones',rec:'Yd recibidas',td:'TD recepción'};
 const def=rrTeam==='SF'?'LAC':'SF';
 by('pos14').innerHTML='<h3>Por posición contra los 32 equipos · '+rrTeam+' ante '+def+'</h3><p>'+GP15+' juegos por equipo (S1–14) · Promedios por juego y puesto NFL. RB incluye FB. Pulsa una posición para consultar las jugadas concedidas por la defensa en Asistente táctico.</p><div class="tiles14">'+Object.entries(db14.matrix[rrTeam]).filter(([p])=>rrPos==='Todos'||p===rrPos).map(([p,rows])=>'<article><button onclick="ProBotNFL.query(\'¿Qué permite '+def+' a '+p+' en '+(p==='QB'?'yardas de pase':p==='RB'?'acarreos':'targets')+'?\')">'+p+' ↗</button>'+table14(['Métrica',rrTeam+' ataque',def+' permite'],Object.entries(rows).map(([k,[a,b,c,d]])=>[labels[k],'<b style="color:'+(b<=10?'#65ceff':'inherit')+'">'+(a/GP15).toFixed(2)+' #'+b+'</b>','<b style="color:'+(d<=10?'#ffa2ad':d>=23?'#5eead4':'inherit')+'">'+(d<=10?'■ ':d>=23?'● ':'')+(c/GP15).toFixed(2)+' #'+d+'</b>']))+'</article>').join('')+'</div>';
}
function quant14(v){let a=v.slice().sort((a,b)=>a-b);return [avg14(a),a[1000],a[5000],a[9000]].map(fmt14)}
function result14(){
 const pct=f=>fmt14(sim14.filter(f).length/100)+'%',v=i=>sim14.map(a=>a[i]),winner=pct(a=>a[2]>0),tie=pct(a=>!a[2]),loss=pct(a=>a[2]<0);
 const col=['#f87171','#9babc0','#38bdf8'];
 let rows=['SF','LAC','Margen SF − LAC','Total','Posesiones'].map((x,i)=>[x,...quant14(v(i===4?5:i))]);
 by('results14').innerHTML='<small>RESULTADOS  /  10,000 PARTIDOS  ·  SEMILLA '+seed14+'</small><div class="duo14"><strong style="color:#f87171">SF '+rows[0][1]+'</strong><span>Media de puntos</span><strong style="color:#38bdf8">'+rows[1][1]+' LAC</strong></div><div style="display:flex;height:9px;border-radius:9px;overflow:hidden">'+[winner,tie,loss].map((w,i)=>'<i style="width:'+w+';background:'+col[i]+'"></i>').join('')+'</div><div class="duo14"><b style="color:#f87171">SF '+winner+'</b>Empate '+tie+'<b style="color:#38bdf8">LAC '+loss+'</b></div><p>Prórroga en '+pct(a=>a[4])+' · Error estándar Monte Carlo máximo de 0.5 puntos porcentuales. El error del modelo es adicional.</p>';
 by('margin14').innerHTML='<small>DISTRIBUCIONES  /  MARCADOR, MARGEN Y TOTAL</small><h3>Marcador, spread (margen) y total</h3>'+table14(['Variable','Media','P10','Mediana','P90'],rows);
 by('box14').innerHTML=clubs.map(c=>'<h3>'+c+' · Box score medio (10,000 partidos)</h3>'+table14(['Jugador','Pos','Int pase','Yd pase','Acar.','Yd tierra','Targets','Rec.','Yd rec.','TD¹'],box14.filter(x=>x.n[0]===c&&x.stats.some(v=>v>=.05)).sort((a,b)=>b.stats[0]+b.stats[2]+b.stats[4]-a.stats[0]-a.stats[2]-a.stats[4]).map(x=>[x.n[1],x.n[2],...x.stats.map(fmt14)]))).join('')+'<p>¹ TD por carrera o recepción. Se omiten participaciones menores a 0.05 en todas las columnas.</p>';
 by('ranges14').innerHTML=table14(['Prop','Media','P10','Mediana','P90'],currentProps.map((p,i)=>['<button onclick="ProBotNFL.open(\''+p.id+'\');">'+p.player+' ('+p.team+') · '+p.shortMarket+' ↗</button>',...quant14(series14[i])]));
 trace14();

}
function trace14(){let i=+by('example14').value;by('log14').innerHTML=table14(['Periodo','Balón','Resultado','SF – LAC','Pase/carrera'],history14[i].map(([q,t,k,s,n])=>[q===5?'OT':'Q'+q,t,k,s,n]))}
function query14(q){setView('tactic');by('ask14').value=q;answer14()}
const clean14=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function answer14(){
 let s=clean14(by('ask14').value),out=by('answers14'),{names,plays}=db14;
 const def=/permit|conced|defensa|contra|ante |vs /.test(s);
 const t=/\b(sf|49ers|niners|san francisco)\b/.test(s)?'SF':/\b(lac|chargers|los angeles)\b/.test(s)?'LAC':by('team14').value;
 const pos=s.replace(/\bte (parece|pido|pregunto)\b/g,'').match(/\b(qb|rb|wr|te)\b/i)?.[1].toUpperCase();
 const down=/tercer|3er|3a|3ª|3rd/.test(s)?3:/primer|1er/.test(s)?1:/segund|2da/.test(s)?2:/cuart[ao] down|4to down|cuarta/.test(s)?4:0;
 const zone=/zona roja|red zone/.test(s),behind=/perdiendo|pierde|abajo|desventaja/.test(s),ahead=/ganando|gana|ventaja/.test(s)&&!behind;
 const gap=/mas de (7|siete)/.test(s)?8:1;
 const rules=[[/yac|despues de la recep/,'YAC',11,20],[/sack|captura/,'Capturas sufridas',9,18],[/touchdown|\btds?\b/,'TD anotados',-1,17],[/yarda.*(tierra|carrera|acarreo)|yd tierra/,'Yd terrestres',10,13],[/acarreo|corrida|carrera/,'Acarreos',10,-1],[/yard.*pase|yd pase/,'Yd de pase',9,12],[/yard|yd rec/,'Yd recibidas',11,14],[/recepc|atrap/,'Recepciones',11,15],[/target|dirigid|buscan/,'Targets',11,-1]];
 const rule=rules.find(r=>r[0].test(s));
 const matches=names.filter(n=>(def?n[0]!==t:n[0]===t)&&s.split(/[^a-z]+/).includes(clean14(n[1].split('.').pop())));
 const known=matches.map(n=>n[1]);
 if(!rule||/primera mitad|segunda mitad|primer cuarto|segundo cuarto|tercer cuarto|cuarto cuarto|semana|ruta|cobertura|separacion|lesion|video|blitz|presion|sin |cuando falta|proye|manana|simula|ultimos/.test(s)){out.textContent='Consulta histórica fuera de alcance. Prueba una pregunta sugerida. No hay vídeo, rutas, coberturas ni escenarios de bajas.';return}
 const [,metric,col,val]=rule,rows=[],totals=new Map();
 for(const p of plays){
  if(p[def?1:0]!==t||down&&p[5]!==down||zone&&(!p[7]||p[7]>20)||behind&&p[8]>-gap||ahead&&p[8]<gap)continue;
  const id=col===-1?(p[17]?p[10]:p[11]):p[col],n=names[id];
  if(!n||pos&&n[2]!==pos||known.length&&!known.includes(n[1]))continue;
  const v=val<0?1:col===-1?p[17]+p[16]:p[val];
  if(!v&&[15,17,18].includes(val)||col===9&&val===12&&p[18]||val===20&&!p[15])continue;
  rows.push([p,n,v]);let rec=totals.get(id)||[n[0]+' · '+n[1],n[2],0,0];rec[2]+=v;rec[3]++;totals.set(id,rec)
 }
 const sum=rows.reduce((a,r)=>a+r[2],0),used=[t,def?'defensa':'ataque',pos,known.join(' '),down?down+'º down':'',zone?'zona roja':'',behind?'abajo ≥'+gap:ahead?'arriba ≥'+gap:''].filter(Boolean).join(' · ');
 out.innerHTML='<small>FILTROS APLICADOS / '+used+'</small>';
 if(!rows.length){out.innerHTML+='<p>Sin registros para esta combinación. Revisa equipo, posición y situación.</p>';return}
 let list=[...totals.values()].sort((a,b)=>b[2]-a[2]);
 out.innerHTML+='<h3>'+list[0][0]+' encabeza la muestra con '+list[0][2]+' · '+metric+'</h3><p>'+sum+' en total · '+rows.length+' jugadas asociadas · '+new Set(rows.map(r=>r[0][2])).size+' de '+GP15+' juegos con registros. Promedio del grupo por partido del equipo '+(sum/GP15).toFixed(2)+'.</p>'+table14(['Jugador','Posición',metric,'Jugadas'],list)+'<h3>Registro de jugadas</h3><input type="range" style="width:100%" aria-label="Jugada" id="step14" min="0" max="'+(rows.length-1)+'" value="0"><div id="field14"></div>';
 function show(){let i=+by('step14').value,[p,n,v]=rows[i];by('field14').innerHTML='<p>'+(i+1)+' / '+rows.length+' · S'+p[2]+' · '+p[0]+' vs '+p[1]+' · Q'+p[3]+' '+p[4]+' · '+p[5]+'º y '+p[6]+' · Diferencia del ataque '+p[8]+'</p><div class="field14"><i style="left:'+(100-p[7])+'%"></i></div><b>'+n[1]+' · '+metric+' '+v+'</b><p>Inicio a '+p[7]+' yd de la anotación · ID '+p[21]+' · '+(p[18]?'Captura':p[10]>=0?'Carrera':p[15]?'Completo':p[19]?'Interceptado':'Incompleto')+' · '+(p[12]+p[13])+' yd · '+(p[16]+p[17]?'TD':'')+'</p>'}
 by('step14').oninput=show;show()
}

let run14;
function newRun14(seed){seed14=seed;run14(seed);result14();}

async function load(){
 const response=await fetch('./nfl/sf-lac-202615.json');
 if(!response.ok)throw Error('No se pudo cargar la muestra');
 db14=await response.json();
 run14=prepare14();run14(seed14);
 by('example14').innerHTML=history14.map((a,i)=>'<option value="'+i+'">'+(i+1)+'</option>').join('');
 by('example14').onchange=trace14;
 by('form14').onsubmit=e=>{e.preventDefault();answer14()};
 by('new14').onclick=()=>newRun14(seed14+1);by('reset14').onclick=()=>newRun14(202615);
 for(const q of ['Targets de SF en tercera oportunidad','¿Qué permite LAC a TE en zona roja en recepciones?','Acarreos de McCaffrey ganando por más de 7','YAC de SF','Yardas de pase de Herbert perdiendo por más de 7','¿Qué permite SF a RB en acarreos?']){
 let b=document.createElement('button');b.textContent=q;b.onclick=()=>query14(q);by('examples14').append(b)}

 ready=true
}
async function enter(){
 const note=by('nfl-status');
 note.hidden=false;note.textContent='Preparando las jugadas y las 10,000 simulaciones…';
 try{
 if(!ready)await (loading??=load());
 if(state.sport!=='nfl'||!['matchup','tactic','sims'].includes(state.view))return;
 currentProps=PICKS;
 rrDraw();result14();answer14();note.hidden=true;
 }catch(e){loading=null;note.textContent='La muestra no está disponible. Pulsa Actualizar para reintentar.';console.error(e)}
}
return {enter,filter,query:query14,open:openProp}
})();
