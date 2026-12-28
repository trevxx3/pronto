/* Pronto NFL · Formato Maestro. Las simulaciones son pares de puntos, sin cuotas. */
;(() => {
'use strict'
const $=s=>document.querySelector(s), el=$('#nfl-panel'), jump=$('#nfl-jump')
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const link=(url,label)=>/^https:\/\//.test(url)?`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} ↗</a>`:esc(label)
const num=(v,n=1)=>Number(v).toFixed(n), pct=(v,n=1)=>num(100*v,n)+'%', sig=v=>(v>0?'+':'')+v
const tz={timeZone:'America/Monterrey'}, fmt=(v,o)=>new Date(v).toLocaleString('es-MX',{...tz,...o}), hr=v=>fmt(v,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}), date=v=>fmt(v,{day:'numeric',month:'short'})
const kickoff=g=>Date.parse(g.start), tag=g=>g.away+' @ '+g.home, eventOf=id=>db.games.find(g=>g.event===id)
const espn=g=>'https://www.espn.com/nfl/boxscore/_/gameId/'+g.event
const nflverse='https://github.com/nflverse/nflverse-data/releases'
const old=g=>GAMES.find(t=>t.links?.['ESPN · previa']?.endsWith('/'+g.event))
const opt=(v,text,cur)=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(text)}</option>`
const btn=(name,k,v,active=false)=>`<button type="button" data-${k}="${esc(v)}" class="${active?'on':''}" aria-pressed="${active}">${esc(name)}</button>`
const tabs=['🏈 1. Líneas & QBs por Horario','📊 2. Props.Cash por Horario','🎯 3. TD Scorers + Radar First TD','🔗 4. Tickets & Slip Grader','📦 5. Box Score P50 por Horario']
const blocks=['Todas las ventanas','🕛 Mediodía · 12:00','🕒 Tarde · 15:05 / 15:25','🌙 Estelar · SNF / MNF']
const slot=g=>hr(g.start)<'15:00'?1:hr(g.start)<'18:00'?2:3
let db,results,trials,loading,gen=0,view,tab=0,windowId=0,gameId='',filter='',who='',track='externos',status='',market='',side='Over',prices=[],combo=[],warn='',match='',bound='',total='',day=''
const initial=new URL(location.href).searchParams
let single=initial.get('partido')||''
if(single){gameId=single;filter=single;tab=[1,2,4].includes(+initial.get('panel'))?+initial.get('panel'):0}
const tkey='pronto.nfl.tips.v1'
function readLocal(){try{const a=JSON.parse(localStorage.getItem(tkey));return Array.isArray(a)?a:[]}catch{return []}}
let personal=readLocal()
const bets=()=>[...db.tips,...personal.filter(t=>eventOf(t.event))]
async function get(file){
 const r=await fetch('./'+file+'.json',{cache:'no-store'})
 if(!r.ok)throw Error(file)
 return r.json()
}
function info(g){return results[g.event]?'Final '+results[g.event].score.join(' – '):kickoff(g)<=Date.now()?'Resultado por confirmar':'Prepartido'}
async function refresh(g,run){
 if(Date.now()<kickoff(g)||results[g.event])return
 try{
  const res=await fetch('https://site.api.espn.com/apis/site/v2/sports/football/nfl/summary?event='+g.event,{cache:'no-store',signal:AbortSignal.timeout(9000)})
  if(!res.ok)throw Error()
  const data=await res.json(), f=data.header.competitions[0]
  if(run!==gen||!f.status.type.completed||!/^STATUS_FINAL/.test(f.status.type.name)||String(f.id)!==g.event)return
  const score=['away','home'].map((s,i)=>{
   const q=f.competitors.find(t=>t.homeAway===s)
   if(!q||q.team.abbreviation!==[g.away,g.home][i]||!/^\d+$/.test(q.score))throw Error()
   return +q.score
  })
  const props={}
  for(const team of data.boxscore?.players||[])for(const cat of team.statistics){
   const kind=({passing:'py',rushing:'ry',receiving:'yd'})[cat.name]
   if(!kind)continue
   for(const a of cat.athletes||[]){
    const v=a.stats[cat.labels.indexOf('YDS')],key=a.athlete.displayName+'|'+kind
    if(/^-?\d+$/.test(v))props[key]=key in props?null:Number(v)
   }
  }
  results[g.event]={score,props}
  if(!el.contains(document.activeElement))paint()
 }catch{if(run===gen){warn='No se pudo confirmar el final con ESPN. Se mantiene pendiente hasta la próxima actualización.';if(view==='tipsters'&&!el.contains(document.activeElement))paint()}}
}
function reset(){gen++;loading=db=trials=results=null;warn='';prices=[]}
async function open(next){
 view=next
 if(state.sport!=='nfl'||!['slate','maestro','combinadas','tipsters'].includes(view))return
 if(next==='combinadas')tab=3
 if(next==='maestro'&&tab===3)tab=0
 const run=gen
 try{
  if(!db){
   loading??=Promise.all([get('seguimiento'),get('resultados'),get('trayectorias')])
   const [raw,final,sims]=await loading
   if(run!==gen)return
   if(!db){
    for(const g of raw.games){
     const all=sims[g.event]
     if(all?.length!==3||all.some(x=>x.some(r=>r.length!==3||r.some(v=>!Number.isInteger(v)||v<0))||x.reduce((s,r)=>s+r[2],0)!==10000))throw Error('muestra')
    }
    db=raw;results=final;trials=sims
    if(!eventOf(gameId)){gameId=db.games[0].event;filter=single=''}
    for(const g of db.games)refresh(g,run)
   }
  }
  if(state.sport==='nfl'&&next===view){
    if(view==='maestro'&&GAMES.length&&!db.games.some(old)){
     setView('slate')
     return
    }
    paint()
   }
 }catch(e){
  console.error(e)
  el.innerHTML='<div class="panel">No se pudo mostrar el seguimiento. Pulsa Actualizar o abre Partidos y Mercados.</div>'
  loading=null
 }
}
function groups(){return db.games.filter(g=>(tab===3||!single||g.event===single)&&(!windowId||slot(g)===windowId)&&(!day||date(g.start)===day))}
function current(){const a=groups();return a.find(g=>g.event===gameId)||a[0]}
const approved=g=>old(g)?.markets.filter(p=>p.status==='approved')||[]
const teamLogo=t=>`<img width="44" height="44" alt="" loading="lazy" src="https://a.espncdn.com/i/teamlogos/nfl/500/${NFL_TEAM_STYLE[t]?.espn||t.toLowerCase()}.png" onerror="this.hidden=true">`
const crestLine=g=>`<div class="sn-sides">${[g.away,g.home].map((t,i)=>`<div>${teamLogo(t)}<strong>${t}</strong><b>${num(g.pts[i])}</b></div>`).join('')}</div>`
function pane(g){
 const p=approved(g),f=old(g),[a,b]=g.pts
 const team=i=>i?g.home:g.away
 const notes=f?f.committee4R.cuantitativo:g.intro
 const risk=f?f.committee4R.abogadoDiablo:'La cobertura de Giants depende de evitar entregas y proteger a McCarthy. Una ventaja temprana de Detroit cambia el volumen de pase.'
 return `<tr>
 <td><div>${crestLine(g)}<small>Marcador proyectado</small></div><strong>${tag(g)}</strong><small>${date(g.start)} · ${hr(g.start)} MTY<br>${esc(g.stadium)}</small>${link(espn(g),info(g))}</td>
 <td><small class="up">Hándicap</small>${[0,1].map(i=>`<b>${team(i)} ${sig(i?-g.hand:g.hand)}</b> (${sig(g.prices[1][i])})`).join('<br>')}<small class="up">Puntos</small><b>${num(g.total)}</b> · O ${sig(g.prices[2][0])} / U ${sig(g.prices[2][1])}<small>ML · ${g.away} ${sig(g.prices[0][0])} / ${g.home} ${sig(g.prices[0][1])}<br>${link(g.link,'Playdoit')} · ${esc(g.cut)}</small>${g.movement?'<details><summary>Movimiento del día</summary><small>'+esc(g.movement)+'</small><small>ML visitante +237 → +265 · ML local −278 → −313. Over −112 → −110 y Under −108 → −110. Hándicap −110 en ambos cortes.</small></details>':'<small>Un solo corte de referencia. Sin movimiento verificable.</small>'}</td>
 <td><b>${esc(g.qb.join(' · '))}</b><small>${esc(g.weather)}</small>${f?[g.away,g.home].map(t=>f.injuries[t]?.OUT?`<small>${t} · ${esc(f.injuries[t].OUT)}</small>`:'').join(''):'<small>NYG sin Adebo, Banks, Mooney ni Runyan. DET sin Harper, Manu ni Miller. St. Brown, cuestionable.</small>'}${link(g.injury,'Parte previo')}</td>
 <td><strong class="blue">Media · ${g.away} ${num(a)} – ${num(b)} ${g.home}</strong><small>Total ${num(a+b)} · Margen ${g.home} ${sig(num(b-a))} · 10,000 simulaciones</small>${esc(notes)}
 <small>${p.map(x=>`<b class="green">${esc(x.label)} (${sig(x.odds)})</b>`).join(' · ')||'Sin selección aprobada.'}</small>
 <details><summary>Riesgo y antecedentes</summary><small>${esc(risk)}</small>${[g.away,g.home].map(t=>{const s=g.hist[t],avg=i=>num(s.reduce((v,x)=>v+x[i],0)/s.length);return `<small>${t} · ${s.length} juegos · Anota ${avg(0)} y recibe ${avg(1)} por partido.</small>`}).join('')}</details></td>
 <td><span class="badge ${p.length?'badge-solido':'badge-agresivo'}">${p.length?esc(p[0].tier):g.historic?'Sin pick':'En revisión'}</span><small>${g.historic?'Archivo del domingo':'Lunes · MNF'}</small>${btn('Spread + Total','combo',g.event)} ${btn('Props','go-props',g.event)} ${btn('Analistas','analistas',g.event)} <a href="./estadio.html?partido=${g.event}">Ver partido ↗</a></td></tr>`
}
function playersTable(g){
 const render=(list,title)=>`<details><summary>${title}</summary><div class="wide"><table><tr><th>Jugador</th><th>Pase yd</th><th>Acar.</th><th>Corrida yd</th><th>Targets</th><th>Rec</th><th>Rec yd</th></tr>${list.map(p=>`<tr><td>${p.team} · ${esc(p.name)} ${g.players&&p.n!=null&&p.n<5?'*':''}</td>${['py','car','ry','tg','rec','yd'].map(k=>'<td>'+(p.d[k]?num(p.d[k][2]):'—')+'</td>').join('')}</tr>`).join('')}</table></div></details>`
 if(old(g))return render(old(g).boxScoreP50,'Jugadores · P50')
 if(!g.players)return '<small>Reparto individual pendiente de verificación.</small>'
 return `<div class="flow line"><b>Escenarios por jugador · P50</b><small>En ambos se excluye a Mooney. El primero usa el reparto reciente con St. Brown y Pacheco. El segundo excluye a ambos y reduce el peso de las semanas recientes. Las medias de equipo se mantienen. Son supuestos de rol y no partes de inactivos.</small>${render(g.players,'Con St. Brown y Pacheco')}${render(g.alternatePlayers,'Sin St. Brown ni Pacheco')}<small>* Menos de cinco juegos con participación ofensiva. Pacheco solo tiene uno en la muestra de Detroit. Las carreras de QB se asignan al titular, incluidas las rodillas al suelo. El modelo pondera el uso reciente, la zona roja y el reparto por posición del rival.</small></div>`
}
function box(g){
 const names=['Intentos de pase','Pases completos','Yardas de pase','TD de pase','Intercepciones','Capturas recibidas','Acarreos','Yardas de carrera','TD de carrera','Scrambles','Pases dirigidos','Jugadas','Series','Puntos']
 return `<article class="panel flow"><div class="row"><h3>${tag(g)} · ${hr(g.start)} MTY</h3><span class="tag">P50 · ${g.med.map(t=>num(t[13])).join(' – ')}</span></div>
 <small>Media ${g.pts.map(x=>num(x)).join(' – ')} · Total P50 ${num(g.bands[1])} · Rango P10–P90 ${g.bands[0]}–${g.bands[2]}</small>
 <div class="wide"><table><thead><tr><th>Equipo</th><th>${g.away} · P50</th><th>${g.home} · P50</th></tr></thead><tbody>${[13,0,1,2,3,4,5,6,7,8,11].map(i=>`<tr><td>${names[i]}</td>${g.med.map((m,k)=>`<td><b>${num(m[i])}</b><small>${g.box[k][i].slice(1).join('–')}</small></td>`).join('')}</tr>`).join('')}</tbody></table></div>
 ${playersTable(g)}
 <small>Debajo de cada mediana se muestran P10 y P90. No se suman medianas individuales para obtener el total.</small></article>`
}
function bars(p,over){
 const f=p.logs.slice(-5),lo=Math.min(0,...f),hi=Math.max(5,...f,p.line*1.3)
 const y=v=>100*(v-lo)/(hi-lo),hit=v=>over?v>p.line:v<p.line
 return `<div class="bars-wrapper"><div class="bars-container"><div class="book-line" style="bottom:${y(p.line)}%"><span class="book-line-tag">${p.line}</span></div>
 ${f.map((v,i)=>`<div class="bar-col"><span class="bar-val" style="bottom:${Math.max(y(0),y(v))+2}%">${v}</span><div class="bar-fill ${hit(v)?'bar-hit':'bar-miss'}" style="bottom:${Math.min(y(0),y(v))}%;height:${Math.max(1,Math.abs(y(v)-y(0)))}%"></div><span class="bar-lbl">S${p.weeks.slice(-5)[i]}</span></div>`).join('')}</div></div>`
}
function props(g){
 const picked=g.props||old(g)?.markets.filter(p=>['py','ry','yd'].includes(p.metric)&&p.side===side).map(p=>({name:p.player,team:p.team,market:({py:'Pase',ry:'Carrera',yd:'Recepción'})[p.metric],line:p.line,odds:[p.odds,p.odds],logs:p.all||[],weeks:p.weeks||[],source:p}))||[]
 const over=side==='Over'
 return picked.map(p=>{
  const f=p.source,logs=p.logs,hit=v=>over?v>p.line:v<p.line, last=logs.slice(-5),m=logs.slice().sort((a,b)=>a-b),med=m.length?(m[Math.floor((m.length-1)/2)]+m[Math.floor(m.length/2)])/2:null
  const metric=({'Recepción':'yd','Pase':'py','Carrera':'ry'})[p.market]
  const sim=(g.players||old(g)?.boxScoreP50)?.find(t=>t.name===p.name&&t.team===p.team)?.d[metric]
  return `<article class="prop-card"><div><div class="prop-top"><div><span class="win-tag W${slot(g)}">${tag(g)} · ${hr(g.start)}</span><div class="player-name">${esc(p.name)} <span class="blue">${p.team}</span></div></div><span class="badge ${f?.status==='approved'?'badge-solido':'badge-agresivo'}">${f?.status==='approved'?esc(f.tier):f?.status==='vetoed'?'Veto':'En revisión'}</span></div>
  <div class="line-box"><div><div class="line-main">${p.market} · ${side} ${p.line}</div><small>${sig(p.odds[over?0:1])} · Playdoit</small></div><div><div class="line-proj">${med==null?'Sin serie':num(med)+' yd'}</div><small>Mediana histórica</small></div></div>
  ${logs.length?bars(p,over)+`<small>Cumple en ${logs.filter(hit).length}/${logs.length} · Recientes ${last.filter(hit).length}/${last.length}</small>`:'Sin serie verificada.'}
  ${sim?`<small class="blue">Proyección P50 · ${num(sim[2])} yd · P10–P90 de ${num(sim[1])} a ${num(sim[3])}</small>`:''}
  <p class="prop-notes">${esc(f?.note||'Reparto preliminar con St. Brown y Pacheco. Falta confirmar inactivos y contrastar el mercado en otras casas.')}</p></div>
  <div class="prop-footer"><span>${esc(g.cut)}</span>${link(g.link,'Línea')}</div></article>`
 }).join('')
}
function tds(g){return g.td.map(t=>{
 const p=old(g)?.markets.find(p=>p.metric==='td'&&p.player===t.name),[n,d]=t.rz
 return `<article class="td-card"><div><div class="td-ribbon"><span class="win-tag W${slot(g)}">${tag(g)} · ${hr(g.start)}</span>${p?`<span class="td-odd-pill">TD ${sig(p.odds)}</span>`:''}</div>
 <div class="row"><span class="player-name">${esc(t.name)} · ${t.team}</span><span class="td-first-pill">Primer TD · ${t.first}/${t.logs.length}</span></div>
 <div class="td-meter-row"><div class="td-meter-labels"><span>Oportunidades en zona roja</span><strong>${n}/${d} · ${pct(n/d)}</strong></div><div class="td-meter-track"><div class="td-meter-fill" style="width:${100*n/d}%"></div></div></div>
 <div class="td-stamps">${t.logs.slice(-5).map((v,i)=>`<div class="td-stamp ${v?'scored':'blank'}">S${t.weeks.slice(-5)[i]}<br>${v} TD</div>`).join('')}</div>
 <small>Anotó por tierra o recepción en ${t.logs.filter(v=>v>0).length}/${t.logs.length} juegos con registro.</small></div><div class="prop-footer">${esc(p?.note||'Sin cuota verificada de TD. Solo antecedentes.')}</div></article>`
}).join('')}

// Cada fila tiene puntos visitante, puntos local y frecuencia en la misma corrida.
function countPairs(rows,line,tot,team,dir){
 let win=0,push=0,sp=0,ou=0
 for(const [a,b,n] of rows){
  const m=(a-b+line)*team,t=(a+b-tot)*dir
  if(m>0)sp+=n
  if(t>0)ou+=n
  if(m>0&&t>0)win+=n
  else if(m>=0&&t>=0)push+=n
 }
 return {win,push,sp,ou,p:win/10000}
}
function ticket(g){
 const [a,b]=g.pts
 return `<div class="columns">
 <div class="rack"><div class="lead flow">
 <label>Partido · hora de Monterrey<select id="sn-game" style="width:100%">${groups().map(t=>opt(t.event,date(t.start)+' · '+hr(t.start)+' · '+tag(t),g.event)).join('')}</select></label>
 <div class="match"><div>${teamLogo(g.away)}<strong class="blue">${g.away}</strong><small>Visitante</small></div><div><div class="score">${num(a)} – ${num(b)}</div><small>Media · 10,000 juegos</small></div><div>${teamLogo(g.home)}<strong class="green">${g.home}</strong><small>Local</small></div></div>
 <div class="track"><i style="width:${100*g.win[0]}%"></i><i class="hit" style="margin-left:auto;width:${100*g.win[2]}%"></i></div>
 <div class="row"><strong class="blue">${pct(g.win[0])}</strong><small>Empate ${pct(g.win[1],2)}</small><strong class="green">${pct(g.win[2])}</strong></div>
 <div class="line row"><b>Spread + Total</b>${btn('Restablecer','restore','yes')}</div>
 <div class="grid3"><label>Spread ${g.away}<input type="number" id="sn-line" step=".5" min="-60" max="60" value="${bound===''?g.hand:bound}"></label>
 <label>Total<input id="sn-total" type="number" min=".5" max="150" step=".5" value="${total===''?g.total:total}"></label>
 <label>Monto MXN<input id="sn-stake" type="number" placeholder="MXN" min="0" max="1000000" step=".01"></label></div>
 <p>${link(g.link,'Playdoit')} · ${esc(g.cut)}<br>${g.away} ${sig(g.hand)} / ${g.home} ${sig(-g.hand)} · Total ${num(g.total)}</p>
 <p>${esc(g.movement||'Una sola observación de las cuotas individuales.')}</p></div>
 <div class="panel flow"><h3>¿Qué mide el cálculo?</h3><p>Se evalúan las dos condiciones en cada marcador, con prórroga. Para ganar deben cumplirse las dos. La cuota de equilibrio es 1 dividido entre la frecuencia conjunta si ninguna selección puede empatar.</p>
 <p>Con líneas enteras se muestra el porcentaje de empates sin fallo. La liquidación y el retorno dependen de las reglas de la casa. El rango compara tres ajustes del modelo, no es un intervalo de confianza.</p><p>${esc(old(g)?.committee4R.abogadoDiablo||g.intro)}</p></div></div>
 <div class="rack"><div id="sn-cruces" class="rack"></div><div class="panel flow"><b>Cómo leer el precio</b><p>Introduce la cuota conjunta, decimal o americana con signo. El EV es una estimación por unidad y el cobro bruto incluye el monto. Una cotización escrita a mano queda solo para la comparación. Ninguna combinación se envía a la banca.</p></div></div></div>`
}
function draw(){
 const g=current(),c=$('#sn-cruces'),l=$('#sn-line'),t=$('#sn-total')
 if(!c)return
 if(!l.value||!t.value||!l.checkValidity()||!t.checkValidity()){c.textContent='Elige dos líneas en pasos de 0.5.';return}
 const h=+l.value,u=+t.value,whole=Number.isInteger(h)||Number.isInteger(u)
 const manual=h!==g.hand||u!==g.total
 combo=[]
 for(const a of [1,-1])for(const b of [1,-1]){
  const vals=trials[g.event].map(r=>countPairs(r,h,u,a,b)),ps=vals.map(v=>v.p)
  combo.push({...vals[0],label:(a===1?g.away:g.home)+' '+sig(a*h)+' · '+(b===1?'Over ':'Under ')+num(u),lo:Math.min(...ps),hi:Math.max(...ps),whole})
 }
 const best=Math.max(...combo.map(v=>v.p))
 c.innerHTML=`<div class="panel flow"><div class="row"><h2>Los cuatro cruces</h2><span class="tag">${manual?'Líneas de prueba':'Líneas individuales'} · Sin aprobación</span></div>
 <p class="amber">${g.historic?'Reconstrucción posterior con simulaciones archivadas antes del partido. Se excluye del historial.':'Sin cuota combinada verificada. La frecuencia más alta por sí sola no demuestra valor.'}</p>
 <p>${g.away} ${sig(h)} cubre en ${pct(combo[0].sp/1e4)} · ${g.home} ${sig(-h)} en ${pct(combo[2].sp/1e4)} · Over ${pct(combo[0].ou/1e4)} · Under ${pct(combo[1].ou/1e4)}.</p></div>
 <div class="grid2 even">${combo.map((r,i)=>`<div class="panel flow ticket ${r.p===best?'top':''}"><div class="up">${r.p===best?'Mayor frecuencia':'Escenario '+(i+1)}</div>
 <h3>${r.label}</h3><div class="row"><strong class="stat green">${pct(r.p,2)}</strong><small>${r.win.toLocaleString('en-US')} de 10,000</small></div>
 <div class="track"><i class="hit" style="width:${r.win/100}%"></i><i class="refund" style="width:${r.push/100}%"></i></div>
 <p>Algún fallo ${pct(1-(r.win+r.push)/1e4,2)}${whole?' · Empate sin fallo '+pct(r.push/1e4,2):''}</p>
 <p>Sensibilidad ${pct(r.lo,2)} – ${pct(r.hi,2)}<br>Diferencia frente a independencia ${sig(num(100*(r.p-r.sp*r.ou/1e8),2))} pp</p>
 ${whole?'<p class="amber">Precio pendiente de reglas de devolución.</p>':r.p===0?'<p>Sin aciertos en la muestra. No se estima precio.</p>':`<div class="row line"><b>Equilibrio</b><strong>${num(1/r.p,3)}×</strong></div>
 <label class="row">Cuota conjunta<input aria-label="Cuota ${r.label}" data-price="${i}" value="${esc(prices[i])}" placeholder="+250 o 3.50"></label><output aria-live="polite" id="ev${i}"></output>`}</div>`).join('')}</div>`
 price()
}
function price(){
 combo.forEach((r,i)=>{
  const out=$('#ev'+i)
  if(!out)return
  const v=(prices[i]||'').trim().replace(',','.').replace('−','-'),n=Number(v)
  const d=/^[+-]\d+$/.test(v)&&Math.abs(n)>=100?(n>0?1+n/100:1-100/n):/^\d+(\.\d+)?$/.test(v)&&n>1&&n<100?n:0
  if(!v||!d||!Number.isFinite(d)){out.textContent=v?'Usa +250, −110 o 3.50.':'Falta precio conjunto';return}
  const stake=$('#sn-stake'),ev=d*r.p-1
  out.textContent='EV estimado '+pct(ev)+' · Rango '+pct(d*r.lo-1)+' a '+pct(d*r.hi-1)+(stake.checkValidity()&&+stake.value>0?' · Cobro si gana $'+num(d*+stake.value,2)+' MXN':'')
 })
}
const method=()=>`<details class="panel"><summary>Fuentes, corte y límites de la simulación</summary><div class="flow">
 <p>Semana 16 de 2026 · Horarios de Monterrey. Datos de ${link(nflverse,'nflverse')} hasta la semana 15. Se ajustan ataque, defensa y localía con 224 juegos. Se combinan dos mitades observadas de partidos distintos, ponderando el margen al descanso. Si hay empate se muestrea una prórroga histórica. Los puntos se generan sin precios ni líneas.</p>
 <p>10,000 trayectorias por partido y ajuste. Regularización central 8 y variantes 4 y 16. El pronóstico de NYG–DET se generó el 27 dic a las 23:03 MTY, con las líneas ya observadas y sin utilizarlas como entrada. Los demás se congelaron el 26 dic a las 23:16 MTY. ${link(db.archive,'Archivo previo del domingo')}.</p>
 <p>Prueba con 117 juegos, semanas 8–15 y entrenamiento solo con semanas anteriores. Error absoluto medio de margen 10.0 puntos y total 10.7. Esta prueba no calibra la rentabilidad de las combinadas. Cambios de QB, lesiones, rotaciones y pocas posesiones pueden alterar el resultado. Se mantienen las aprobaciones originales.</p></div></details>`
function master(){
 let list=groups()
 if(!list.length){windowId=0;day='';list=groups()}
 const g=current()
 const head=`<div class="hero-header"><div class="header-top-row"><div class="title-block"><span class="brand-badge">⏱ NFL · Formato Maestro · Semana 16</span>
 <h1>Cartelera NFL por bloques horarios</h1><p>27–28 dic 2026 · Monterrey · ${list.length} ${list.length===1?'partido':'partidos'}</p></div>
 <div class="tools"><a class="engine-pill" style="display:inline-flex;color:var(--mint);text-decoration:none" href="./estadio.html?partido=${g.event}">Estadio ↗</a><select aria-label="Fecha" class="mini-ctrl" id="sn-day">${opt('','Ambos días',day)+[...new Set(db.games.map(o=>date(o.start)))].map(v=>opt(v,v,day)).join('')}</select>${btn('Tipsters y X','go','tipsters')}</div></div>
 <form id="ask-master" class="tools" style="margin-top:10px"><input style="flex:1;min-width:124px" type="search" name="q" aria-label="Pide un partido" placeholder="Analízame Giants vs Lions" required maxlength="160"><button class="on">Analizar ↗</button></form><div class="window-selector-bar">${blocks.map((b,i)=>`<button class="win-btn ${i===windowId?'active':''}" data-window="${i}" aria-pressed="${i===windowId}">${b}</button>`).join('')}</div>
 <nav class="nav-tabs">${tabs.map((b,i)=>`<button class="tab-btn ${i===tab?'active':''}" data-tab="${i}" aria-pressed="${i===tab}">${b}</button>`).join('')}</nav></div>`
 const tips=tab===1?`<div class="row panel"><div class="tools">${['Over','Under'].map(v=>btn(v,'side',v,v===side)).join('')}</div><p>Registros de 2026 con participación estadística, incluidos partidos parciales. Las barras muestran hasta cinco juegos y el trazo indica la línea. La frecuencia histórica no es la probabilidad proyectada.</p></div>`:tab===2?`<p class="panel">Primer TD cuenta quién anotó el primer touchdown de todo el juego por carrera o recepción. El denominador incluye partidos con registro del jugador. La barra mide acarreos y pases dirigidos dentro de la yarda 20 rival sobre el total de su equipo en esos partidos. Sin cuota de primer TD, el radar es descriptivo.</p>`:''
 return `<div class="maestro">${head}<div class="rack">${tips}${tab===3?ticket(g):[...new Set(list.map(q=>date(q.start)))].map(dt=>[1,2,3].map(i=>{
 const rows=list.filter(v=>date(v.start)===dt&&slot(v)===i)
 if(!rows.length)return ''
 const body=tab===0?`<div class="card table-wrap"><table class="match-table"><thead><tr>${['Hora / Partido','Línea y movimiento','QBs, clima y lesiones','Lectura ProBot y mejor ángulo','Nivel'].map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${rows.map(pane).join('')}</tbody></table></div>`:`<div class="${tab===4?'grid-2':'grid-3'}">${rows.map(tab===4?box:tab===2?tds:props).join('')||'<p>Sin datos verificados para esta ventana.</p>'}</div>`
 return `<section><div class="window-banner w${i}"><span>${dt.toUpperCase()} · ${blocks[i].split(" · ")[0]} · ${[...new Set(rows.map(t=>hr(t.start)))].join(' / ')} MTY</span><span class="badge ${i===1?'badge-solido':i===2?'badge-agresivo':'badge-atrevido'}">${rows.length} ${rows.length===1?'partido':'partidos'}</span></div>${body}</section>`
 }).join('')).join('')}${method()}</div></div>`
}

// Registro independiente de la banca y de las selecciones aprobadas.
const kinds={ml:'Ganador',spread:'Spread',total:'Total',py:'Yardas de pase',ry:'Yardas de carrera',yd:'Yardas recibidas'}
function label(t){
 if(t.kind==='score')return t.score.join(' – ')
 if(t.kind==='spread')return t.target+' '+sig(t.line)
 if(t.kind==='ml')return t.target+' ML'
 return (t.target?t.target+' · ':'')+kinds[t.kind]+' '+(t.side===1?'Over ':'Under ')+t.line
}
function grade(t){
 const g=eventOf(t.event),r=results[t.event]
 if(!r||Date.parse(t.saved||(g.historic?db.archivedAt:db.registered))>=kickoff(g))return {code:'P',text:'Pendiente'}
 const [a,b]=r.score, prop=['py','ry','yd'].includes(t.kind)
 const raw=t.kind==='total'?a+b:prop?r.props[t.target+'|'+t.kind]:(a-b)*(t.target===g.away?1:-1)
 if(!Number.isFinite(raw))return {code:'P',text:'Revisar participación o estadística'}
 const diff=prop||t.kind==='total'?(raw-t.line)*t.side:raw+(t.kind==='spread'?t.line:0)
 const code=diff===0?'D':diff>0?'A':'F',has=t.price!=null
 const u=!has?null:code==='A'?(t.price>0?t.price/100:100/-t.price):code==='D'?0:-1
 return {code,u,text:({A:'Acierto',F:'Fallo',D:'Devolución'})[code]+' · '+(prop?raw+' yd':t.kind==='total'?raw+' pts':r.score.join(' – '))}
}
function stats(list){
 const rows=list.map(grade),n=c=>rows.filter(i=>i.code===c).length
 const paid=rows.filter(i=>i.u!=null),u=paid.reduce((s,v)=>s+v.u,0)
 return {w:n('A'),l:n('F'),d:n('D'),p:n('P'),n:paid.length,net:paid.length?sig(num(u,2))+' u':'—',roi:paid.length?pct(u/paid.length):'—'}
}
function localPrice(t,g){
 let line=t.line,odds
 if(['spread','ml'].includes(t.kind)){
  const i=t.target===g.away?0:1
  line=t.kind==='ml'?0:i?-g.hand:g.hand
  odds=g.prices[t.kind==='ml'?0:1][i]
 }else if(t.kind==='total'){line=g.total;odds=g.prices[2][t.side===1?0:1]}
 else{
  const p=g.props?.find(v=>v.name===t.target&&v.market===({ry:'Carrera',py:'Pase',yd:'Recepción'})[t.kind])
  const q=old(g)?.markets.find(v=>v.player===t.target&&v.metric===t.kind&&v.side===(t.side===1?'Over':'Under'))
  if(!p&&!q)return ''
  line=p?.line??q.line;odds=p?p.odds[t.side===1?0:1]:q.odds
 }
 return 'Playdoit · '+(t.kind==='ml'?t.target:t.kind==='spread'?sig(line):line)+' ('+sig(odds)+')'+(line!==t.line?' · Otra línea':' · Misma línea')
}
function record(t){
 const g=eventOf(t.event),s=grade(t),at=t.saved||(g.historic?db.archivedAt:db.registered)
 return `<article class="panel flow pick">
 <div class="row"><div class="up">${tag(g)} · ${date(g.start)} · ${hr(g.start)}</div><strong class="${s.code==='A'?'green':s.code==='F'?'red':'amber'}">${s.text}</strong></div>
 <div class="row"><h3>${esc(label(t))}</h3><b>${t.price==null?'Sin cuota':sig(t.price)}</b></div>
 <div><strong>${esc(t.author)}</strong> · ${link(t.url,t.medium)} ${t.profile?link(t.profile,'Perfil de X'):''}</div>
 <p>${esc(t.note)}</p><small>${esc(localPrice(t,g))}</small>
 <div class="row line"><small>${t.saved?'Guardado local':'Registrado'} · ${date(at)} · ${hr(at)} MTY</small>${link(espn(g),results[t.event]?'Resultado':'Partido')}${s.u!=null?'<b>'+sig(num(s.u,2))+' u</b>':''}</div></article>`
}
function form(){
 const slots=db.games.filter(g=>kickoff(g)>Date.now())
 if(!slots.length)return ''
 return `<details class="panel" id="sn-entry"><summary>＋ Registrar publicación de X antes del partido</summary>
 <form id="sn-form" class="flow"><p>Los registros personales se guardan en este navegador y se califican aparte. Copia la publicación original. No se sigue ni se publica desde tu cuenta.</p>
 <div class="grid2"><label>Partido<select name="event" style="width:100%">${slots.map(g=>opt(g.event,tag(g),filter)).join('')}</select></label>
 <label>Analista o cuenta de X<input required name="author" maxlength="64" placeholder="@analista"></label>
 <label>Enlace a la publicación<input type="url" required name="url" placeholder="https://x.com/usuario/status/…"></label>
 <label>Mercado<select name="kind" style="width:100%">${Object.entries(kinds).map(([k,v])=>opt(k,v,'spread')).join('')}</select></label>
 <label id="sn-pick-team">Equipo<select style="width:100%" name="team"></select></label>
 <label id="sn-pick-player">Jugador como aparece en ESPN<input name="player" maxlength="70" placeholder="Malik Nabers"></label>
 <label id="sn-pick-side">Lado<select name="side" style="width:100%"><option value="1">Over</option><option value="-1">Under</option></select></label>
 <label id="sn-pick-line">Línea publicada con signo para spread<input name="line" step=".5" type="number" required min="-100" max="999"></label>
 <label>Momio americano de origen, opcional<input name="price" placeholder="-110 o +120"></label></div>
 <div class="row"><button type="submit" class="on">Guardar en este navegador</button><span id="sn-error" class="amber" role="alert"></span></div></form></details>`
}
function setupForm(){
 const f=$('#sn-form')
 if(!f)return
 const z=f.elements,k=z.kind.value,g=eventOf(z.event.value),team=['ml','spread'].includes(k),prop=['py','ry','yd'].includes(k)
 $('#sn-pick-team').hidden=!team;$('#sn-pick-player').hidden=!prop;$('#sn-pick-line').hidden=k==='ml';$('#sn-pick-side').hidden=team
 z.line.required=k!=='ml';z.player.required=prop
 z.team.innerHTML=[g.away,g.home].map(t=>opt(t,t,z.team.value)).join('')
}
function save(e){
 if(e.target.id!=='sn-form')return
 e.preventDefault()
 const v=Object.fromEntries(new FormData(e.target)),g=eventOf(v.event),kind=v.kind
 const team=['ml','spread'].includes(kind),price=v.price.trim()?Number(v.price.trim().replace('−','-')):null
 const fail=s=>$('#sn-error').textContent=s
 const url=v.url.match(/^https:\/\/(?:www\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]+)\/status\/(\d+)/i)
 if(!url||!v.author.trim())return fail('Revisa el autor y el enlace original de X.')
 if(price!=null&&(!Number.isInteger(price)||Math.abs(price)<100||Math.abs(price)>100000))return fail('Revisa el momio americano.')
 if(kickoff(g)<=Date.now()||results[g.event])return fail('La ventana de registro terminó.')
 const t={event:g.event,author:v.author.trim(),medium:'X · @'+url[1],url:url[0],kind,target:team?v.team:kind==='total'?'':v.player.trim(),line:kind==='ml'?0:+v.line,side:team?1:+v.side,price,saved:new Date().toISOString(),note:'Registro manual sin verificación editorial.'}
 if((!team&&t.line<0)||(kind!=='total'&&!t.target))return fail('Revisa jugador y línea.')
 if(personal.some(x=>x.event===t.event&&x.kind===kind&&x.target===t.target&&(x.url===t.url||x.author.toLowerCase()===t.author.toLowerCase())))return fail('Ya hay un registro para este autor y mercado.')
 try{localStorage.setItem(tkey,JSON.stringify([...personal,t]))}catch{return fail('El navegador no permitió guardar.')}
 personal.push(t);track='local';filter=who=market=status='';paint()
}
function tracker(){
 const groups=[['externos','Analistas'],['x','Publicaciones de X'],['local','Mis registros de X'],['score','Marcadores NFL'],['model','ProBot 5.2']]
 const c=track==='x'
 const source=bets().filter(t=>track==='model'?t.model:track==='score'?t.kind==='score':track==='local'?t.saved:!t.saved&&!t.model&&t.kind!=='score')
 const authors=[...new Set(source.map(t=>t.author))].sort()
 const list=source.filter(t=>(!filter||t.event===filter)&&(!who||t.author===who)&&(!market||market===t.kind)&&(!status||(grade(t).code==='P')===(status==='P')))
 const s=stats(list),cards=[['Aciertos / Fallos / Dev.',s.w+' / '+s.l+' / '+s.d],['Pendientes',s.p],['Neto · '+s.n+' con cuota',s.net],['ROI · 1 u por registro',s.roi]]
 const intro=`<div class="lead rack"><div class="row"><div><span class="up">NFL · Seguimiento por fuente</span><h2>Tipsters y analistas de X</h2></div><div class="tools">${btn('Cartelera','go','maestro')}${btn('Exportar historial','csv','all')}</div></div>
 <div class="tools">${groups.map(([k,n])=>btn(n,'track',k,k===track)).join('')}</div>
 <div class="tools"><select id="sn-filter" aria-label="Partido">${opt('','Todos los partidos',filter)+db.games.map(g=>opt(g.event,date(g.start)+' · '+tag(g),filter)).join('')}</select>
 ${c?'':`<select id="sn-who" aria-label="Analista">${opt('','Todos los autores',who)+authors.map(a=>opt(a,a,who)).join('')}</select>`}
 ${c||track==='score'?'':`<select id="sn-market" aria-label="Mercado">${opt('','Todos los mercados',market)+Object.entries(kinds).map(([k,v])=>opt(k,v,market)).join('')}</select>
 <select id="sn-status" aria-label="Estado">${opt('','Todos los estados',status)+opt('P','Pendientes',status)+opt('F','Calificados',status)}</select>`}${btn('Limpiar filtros','clear','t')}</div>
 ${warn?'<small class="amber">'+warn+'</small>':''}</div>`
 let body
 if(c){
  body=`<div class="flow panel"><h3>Contexto táctico · sin efecto en el ROI</h3><p>Los enlaces de X se distinguen de los artículos firmados. Un comentario de uso, clima o simulación sin una línea registrada no recibe un acierto. Para guardar selecciones nuevas usa el formulario.</p></div><div class="grid2">${db.x.filter(([a])=>!filter||(!a&&eventOf(filter).historic)||a===eventOf(filter).away).map(([a,name,url,text,video])=>{
   const g=db.games.find(v=>v.away===a)
   return `<div class="panel flow"><div class="row"><b>${esc(name)}</b><span class="tag">${g?tag(g):'Jornada del domingo'}</span></div><p>${esc(text)}</p><div class="row">${link(url,'Publicación en X')}${video?link(video,'Video enlazado'):g?link(espn(g),'Contraste ESPN'):''}</div></div>`
  }).join('')}</div>`
 }else if(track==='score'){
  body=`<div class="panel flow"><p>Proyecciones editoriales. El error se mide en puntos absolutos del margen y del total. No se infieren apuestas ni cuotas.</p><div class="wide"><table><tr><th>Autor</th><th>Visitante – Local</th><th>Error margen</th><th>Error total</th></tr>${list.map(t=>{
  const [a,b]=t.score,r=results[t.event]?.score
  return `<tr><td>${link(t.url,t.author)}</td><td>${tag(eventOf(t.event))} · ${a} – ${b}</td><td>${r?Math.abs(a-b-r[0]+r[1]):'Pendiente'}</td><td>${r?Math.abs(a+b-r[0]-r[1]):'Pendiente'}</td></tr>`
 }).join('')}</table></div>${list.length?'':'Sin marcadores para este filtro.'}</div>`
 }else{
 const ranking=authors.map(a=>[a,list.filter(t=>t.author===a)]).filter(([,l])=>l.length)
 body=`<div class="grid4 even">${cards.map(([k,v])=>`<div class="panel"><small>${k}</small><div class="stat">${v}</div></div>`).join('')}</div>
 <div class="panel flow"><div class="row"><h3>Resultados por autor</h3><span class="tag">${list.length} registros · ${new Set(list.map(t=>t.event)).size} partidos</span></div>
 <p>La muestra inicial es pequeña. Los pronósticos de un mismo juego pueden depender entre sí. El rendimiento solo usa cuotas de origen registradas y liquidadas. Una unidad por selección, con devolución a cero. No se sustituyen precios con los de Playdoit.</p>
 ${ranking.length?`<div class="wide"><table><thead><tr><th>Autor</th><th>Juegos</th><th>A – F – D</th><th>En espera</th><th>Con cuota liquidados</th><th>Unidades</th><th>ROI</th></tr></thead><tbody>${ranking.map(([a,l])=>{const s=stats(l);return `<tr><td>${btn(a,'author',a,a===who)}</td><td>${new Set(l.map(t=>t.event)).size}</td><td>${s.w} – ${s.l} – ${s.d}</td><td>${s.p}</td><td>${s.n}</td><td>${s.net}</td><td>${s.roi}</td></tr>`}).join('')}</tbody></table></div>`:'<p>No hay registros con estos filtros.</p>'}
 <details><summary>Cómo se califican las fuentes</summary><p>La serie pública contiene únicamente pronósticos registrados antes del inicio. ${link(db.archive,'Corte del domingo')}. El lunes se registró el ${date(db.registered)} a las ${hr(db.registered)} MTY. El valor en el cierre requiere un precio final comparable, todavía sin registro. El historial es una muestra de las selecciones observadas, no el historial completo del autor.</p><p>Al abrir o actualizar la página se consultan en ESPN los partidos pendientes que ya iniciaron. Solo se califican marcadores finales. Si la estadística del jugador falta, queda para revisión. Las fuentes y las líneas se incorporan por separado, sin lectura automática de X. Las unidades son hipotéticas y están separadas de tu banca.</p></details></div>
 <div class="grid2 even">${list.map(record).join('')}</div>`
 }
 return `<div class="rack">${intro}${form()}${body}</div>`
}
function exportFile(){
 const rows=[['Partido','Inicio UTC','Registro','Autor','Medio','Pronóstico','Cuota','Resultado','Unidades','Fuente'],...bets().map(t=>{
 const g=eventOf(t.event),s=grade(t)
 return [tag(g),g.start,t.saved||(g.historic?db.archivedAt:db.registered),t.author,t.medium,label(t),t.price,t.kind==='score'?info(g):s.text,s.u,t.url]
 })]
 const csv=rows.map(r=>r.map(v=>'"'+(typeof v==='string'&&/^\s*[=+@-]/.test(v)?"'":'')+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='seguimiento-nfl.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}

function paint(){
 if(!db||state.sport!=='nfl')return
 if(view==='slate'){
  jump.innerHTML=`<div class="row lead miniNav"><b><i class="crest"></i> NFL · Semana 16</b><div class="tools">${btn('Formato Maestro','go','maestro')}${btn('Spread + Total','go','combinadas')}${btn('Tipsters y X','go','tipsters')}</div></div>`
  return
 }
 if(!isPanel(view))return
 const nav=document.querySelector('#top-nav'),onBtn=nav.querySelector('[data-view="'+view+'"]')
 if(onBtn&&nav.scrollWidth>nav.clientWidth)nav.scrollLeft+=onBtn.getBoundingClientRect().left-nav.getBoundingClientRect().left-6
 const u=new URL(location.href),pick=view==='tipsters'?filter:tab===3?current()?.event:single
 if(pick)u.searchParams.set('partido',pick);else u.searchParams.delete('partido')
 if(view==='maestro'&&tab)u.searchParams.set('panel',tab);else u.searchParams.delete('panel')
 try{history.replaceState(null,'',u)}catch{}
 const x=$('.sn .nav-tabs')?.scrollLeft||0,y=$('.sn .window-selector-bar')?.scrollLeft||0
 el.innerHTML=view==='tipsters'?tracker():master()
 if(view==='tipsters')setupForm()
 else{
  if(tab===3)draw()
  for(const [sel,prev] of [['.nav-tabs',x],['.window-selector-bar',y]]){
   const box=el.querySelector(sel),on=box.querySelector('.active')
   box.scrollLeft=prev
   if(on.getBoundingClientRect().left<box.getBoundingClientRect().left||on.getBoundingClientRect().right>box.getBoundingClientRect().right)box.scrollLeft+=on.getBoundingClientRect().left-box.getBoundingClientRect().left
  }
 }
}
function clearPrice(){bound=total='';prices=[]}
function move(v){setView(v);window.scrollTo(0,0)}
function action(e){
 const b=e.target.closest('button')
 if(!b)return
 const k=b.dataset
 if(k.go){if(k.go==='maestro'){tab=0;single=''}move(k.go);return}
 if(!db)return
 if(k.combo){
  if(!eventOf(k.combo)){showToast('Sin simulación conjunta para este juego');return}
  day='';windowId=0;single='';gameId=k.combo;clearPrice();move('combinadas');return
 }
 if(k.goProps){gameId=single=k.goProps;day='';windowId=0;tab=1;side='Over';clearPrice();move('maestro');return}
 if(k.analistas){filter=k.analistas;track='externos';who=market=status='';move('tipsters');return}
 if(k.tab!=null){
  tab=+k.tab
  if(tab===3&&view!=='combinadas'){setView('combinadas');return}
  if(tab!==3&&view==='combinadas'){setView('maestro');return}
 }else if(k.window!=null){single='';windowId=+k.window;if(!groups().length)day='';clearPrice()}
 else if(k.side)side=k.side
 else if(k.track){track=k.track;who=status=market=''}
 else if(k.author)who=who===k.author?'':k.author
 else if(k.clear)filter=who=market=status=''
 else if(k.csv){exportFile();return}
 else if(k.restore)clearPrice()
 else return
 paint()
}
el.addEventListener('click',action)
jump.addEventListener('click',action)
$('#slate-groups').addEventListener('click',e=>{if(e.target.closest('[data-combo]'))action(e)})
el.addEventListener('change',e=>{
 const {id,value,name}=e.target
 if(e.target.closest('#sn-form')){if(['kind','event'].includes(name))setupForm();return}
 if(id==='sn-game'){gameId=value;single='';clearPrice()}
 else if(id==='sn-filter')filter=value
 else if(id==='sn-day'){day=value;single='';windowId=0;clearPrice()}
 else if(id==='sn-who')who=value
 else if(id==='sn-status')status=value
 else if(id==='sn-market')market=value
 else return
 paint()
})
el.addEventListener('input',e=>{
 const {id,value,dataset}=e.target
 if(id==='sn-line'||id==='sn-total'){
  prices=[];bound=$('#sn-line').value;total=$('#sn-total').value;draw()
 }else if(dataset.price!=null){prices[dataset.price]=value;price()}
 else if(id==='sn-stake')price()
})
el.addEventListener('submit',e=>{
 if(e.target.id==='ask-master'){e.preventDefault();location.href='./estadio.html?q='+encodeURIComponent(e.target.elements.q.value)}
 else save(e)
})
window.Sniper={open,reset}
if(state.sport==='nfl'&&GAMES.length)open(state.view)
})()
