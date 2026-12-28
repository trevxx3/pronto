'use strict'
const $=s=>document.querySelector(s),canvas=$('#stadium'),ctx=canvas.getContext('2d',{alpha:true})
const names={BUF:'Bills',HOU:'Texans',DEN:'Broncos',WAS:'Commanders',WSH:'Commanders',CHI:'Bears',MIN:'Vikings',CIN:'Bengals',IND:'Colts',PHI:'Eagles',LAR:'Rams',SEA:'Seahawks',GB:'Packers',NYG:'Giants',DET:'Lions',TB:'Buccaneers',ATL:'Falcons',CLE:'Browns',BAL:'Ravens',LAC:'Chargers',MIA:'Dolphins',ARI:'Cardinals',NO:'Saints',NE:'Patriots',NYJ:'Jets',CAR:'Panthers',PIT:'Steelers',TEN:'Titans',LV:'Raiders',SF:'49ers',KC:'Chiefs',JAX:'Jaguars',DAL:'Cowboys'}
const color=['#62ccff','#ceff50','#ff9166','#b397ff','#708394'],initial=.245
let archive=[],ahead=[],db,data,g,scenes=[],idx=0,focus=-1,rotation=initial,tilt=.73,target=.73,width,height,zoom=1,frame=0,t0=0,pointer=null
let base=[],bySeat=[],colorMap=[],visibleSeats=[]
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const sig=v=>(v>0?'+':'')+v,percent=n=>(n/100).toFixed(2)+'%',count=n=>n.toLocaleString('en-US')
const ref=(view,extra='')=>'./?sport=nfl&view='+view+'&partido='+g.event+extra
const time=v=>new Date(v).toLocaleTimeString('es-MX',{hourCycle:'h23',hour:'2-digit',minute:'2-digit',timeZone:'America/Monterrey'})
const day=v=>new Date(v).toLocaleDateString('es-MX',{day:'numeric',month:'short',timeZone:'America/Monterrey'})
// Anillos redondeados, con pasillos cada diez asientos y dos entrepisos.
function point(n,r,h=0){
 const a=67+r,b=34+r,rd=22+r,x=a-rd,y=b-rd
 const arc=Math.PI*rd/2,quad=x+y+arc
 let t=(((n%1)+1)%1)*4,section=Math.floor(t);t=(t-section)*quad
 if(section%2)t=quad-t
 let u,v
 if(t<x){u=t;v=-b}
 else if(t<x+arc){let q=(t-x)/rd;u=x+rd*Math.sin(q);v=-y-rd*Math.cos(q)}
 else{u=a;v=-y+t-x-arc}
 return [section>1?-u:u,section===0||section===3?v:-v,h]
}
for(let n=0;n<50;n++){
 const level=+(n>=18)+(n>=35),r=2+n*.68+level*2.2,h=2+n*.48+level*2.4
 for(let k=0;k<200;k++){
  const v=(k+.5+(.45-(k%10)/10)*1.26)/200
  base.push([...point(v,r,h),k*50+n,n,k])
 }
}
function project(x,y,z){
 const a=x*cs-y*sn,b=x*sn+y*cs,depth=b*ct+z*st
 const perspective=1/(1-depth/510)
 return [width*.51+a*zoom*perspective,height*.53+((b*st-z*ct)+6*ct)*zoom*perspective,depth,perspective]
}
let cs,sn,ct,st
function path(ps,fill,stroke,w=1,closed=true){
 ctx.beginPath()
 for(const p of ps){const v=project(...p);ctx.lineTo(v[0],v[1])}
 if(closed)ctx.closePath()
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}
}
function quad(l,t,r,b,c,z=0){path([[l,t,z],[r,t,z],[r,b,z],[l,b,z]],c)}
function line(a,b,c,w=1){path([a,b],null,c,w,false)}
function ring(r,h,c,w=1,f=null){path(Array.from({length:160},(_,i)=>point(i/160,r,h)),f,c,w)}
function pitch(){
 quad(-62,-28.5,62,28.5,'#9ab3aa')
 quad(-61.5,-28,61.5,28,'#0c1b1c')
 quad(-60,-26.67,60,26.67,'#b5d7ce')
 for(let j=-50;j<50;j+=5)quad(j,-26.3,j+4.82,26.3,j%10?'#123a35':'#144339')
 quad(-59.7,-26.3,-50.3,26.3,'#12537a')
 quad(50.25,-26.3,59.7,26.3,'#4d6b23')
 for(let i=-49;i<50;i++)if(i%5)for(let y of [-24.5,-3.1,3.1,24.5])line([i,y-.45,0],[i,y+.45,0],'#d6fffeb0',.52)
 for(let i=-40;i<50;i+=10)for(let j of [-1,1]){
  const [x,y]=project(i,18*j,0)
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(sn*st,cs)+(j===1?0:Math.PI));ctx.scale(1,st)
  ctx.fillStyle='#ebfdf4';ctx.font='bold '+(zoom*2.6)+'px sans-serif';ctx.textAlign='center';ctx.fillText(50-Math.abs(i),0,0);ctx.restore()
 }
 for(const i of [-1,1]){
  const [x,y]=project(i*55,0,0)
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(cs*st,-sn)*1+(i===1?Math.PI:0));ctx.scale(st,1)
  ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle='#e5f4eb';ctx.font='900 '+zoom*6.5+'px sans-serif';ctx.fillText(i<0?g.away:g.home,0,0);ctx.restore()
  line([i*60,0,0],[i*60,0,4],'#ffd461',1.3)
  line([i*60,-3,4],[i*60,3,4],'#ffd461',1.35)
  for(let j of [-3,3])line([i*60,j,4],[i*60,j,12],'#ffda75',1)
 }
 const [x,y]=project(0,0,0)
 ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(sn*st,cs));ctx.scale(1,st)
 ctx.beginPath();ctx.arc(0,0,7*zoom,0,TAU);ctx.fillStyle='#0c1c24';ctx.fill();ctx.strokeStyle='#b6e6d2';ctx.stroke()
 ctx.fillStyle='#ceff50';ctx.font='italic 900 '+zoom*6+'px sans-serif';ctx.textAlign='center';ctx.fillText('PB',0,zoom*2);ctx.restore()
}
function draw(now){
 frame=0
 if(!g||!width||g.preliminary)return
 if(!reduced)tilt+=.16*(target-tilt)
 else tilt=target
 const enter=reduced?1:clamp((now-t0)/820,0,1),intro=Math.pow(1-enter,3)
 cs=Math.cos(rotation-intro*.18);sn=Math.sin(rotation-intro*.18)
 ct=Math.cos(tilt);st=Math.sin(tilt)
 zoom=Math.min(width/242,(height-(width<540?39:59))/(175*st+38*ct))* (1-.1*intro)
 const m=ctx
 m.clearRect(0,0,width,height)
 const grad=m.createRadialGradient(width/2,height/2,0,width/2,height/2,width*.46)
 grad.addColorStop(0,'#21544b8c');grad.addColorStop(.65,'#102d4144');grad.addColorStop(1,'#182c3e00')
 m.fillStyle=grad;m.fillRect(0,0,width,height)
 for(let r=45;r<69;r+=8)ring(r,0,'#6587961e',.7)
 for(let i=0;i<100;i++){
  const a=i/100,b=(i+1)/100
  path([point(a,39.9,0),point(b,39.9,0),point(b,42,31),point(a,42,31)],i%2?'#142530':'#10212c','#253845',.5)
 }
 ring(42,31,'#627a8b',1.4,'#08131c')
 ring(40.6,30,'#9bc9ec',.7,'#101d29')
 ring(29.25,21.8,'#405164',1.7,'#0c161f')
 ring(15.3,11.9,'#345467',1.3,'#08131b')
 ring(1,1,'#8da7b6',1,'#07131a')
 pitch()
 for(let k=0;k<20;k++){
  const f=k/20
  line(point(f,1,1.4),point(f,40.5,30.6),'#506c814d',.85)
 }
 visibleSeats=[]
 const size=clamp(zoom*.57,.85,3)
 for(let phase=0;phase<2;phase++)for(const [x,y,z,id,row,k] of base){
  if((x*sn+y*cs>0)!==!!phase)continue
  const [u,v,,p]=project(x,y,z),key=bySeat[id],active=focus===-1||focus===key
  const w=size*p*(row%6===0?1.1:1)
  m.fillStyle=active?colorMap[key][(id*73+row*41+k*19+Math.trunc(id*id/27))%6]:'#213543'
  m.fillRect(u-w*.57,v-w*.44,w*1.14,w*.88)
  visibleSeats.push([u,v,key])
 }
 for(let i=0;i<20;i++){
  const f=(i+.5)/20
  path([point(f-.016,41.4,31.4),point(f+.016,41.4,31.4)],null,'#7fa1b6',2,false)
  if(i%5===0||i%5===4){
   m.shadowBlur=zoom*4;m.shadowColor='#9ddaff'
   line(point(f-.013,41.4,31.6),point(f+.013,41.4,31.6),'#e2f6ff',Math.max(1,zoom*.56))
   m.shadowBlur=0
  }
 }
 if((enter<1||Math.abs(tilt-target)>.001)&&!reduced)request()
}
function request(){if(!frame)frame=requestAnimationFrame(draw)}
function resize(){
 const dpr=Math.min(window.devicePixelRatio||1,2)
 width=canvas.clientWidth;height=canvas.clientHeight;canvas.width=width*dpr;canvas.height=height*dpr
 ctx.setTransform(dpr,0,0,dpr,0,0);request()
}
function illuminate(i){
 focus=i
 const pick=scenes[focus],neutral=10000-scenes.reduce((v,s)=>v+s.n,0)
 $('#tally').textContent=pick?pick.label+' / '+percent(pick.n)+' · '+count(pick.n)+' DE 10,000':'10,000 ASIENTOS / '+(neutral?count(neutral)+' CON IGUALDAD':'4 ESCENARIOS')
 document.querySelectorAll('#scenes button').forEach((b,k)=>b.setAttribute('aria-pressed',k===focus))
 const fair=pick&&pick.n&&!neutral?' Equilibrio '+(10000/pick.n).toFixed(3)+'×.':''
 const desc=pick?pick.label+' se cumplió en '+count(pick.n)+' de 10,000 partidos.'+fair:'Se muestran los cuatro escenarios.'
 $('#explanation').innerHTML='<p>'+desc+(neutral?' En gris, '+count(neutral)+' marcadores igualaron al menos una línea.':'')+' Sin cuota conjunta confirmada.</p><a href="'+ref('combinadas')+'">Probar otras líneas ↗</a>'
 request()
}
function choose(n){
 const all=[...db.games,...ahead];idx=(n+all.length)%all.length;g=all[idx]
 $('#answers').hidden=true
 $('.lab').hidden=$('.more').hidden=$('.poster').hidden=!!g.preliminary
 $('#book').href=g.preliminary?'./?sport=nfl&view=maestro':ref('combinadas')
 readMatch()

 const url=new URL(location.href);url.searchParams.delete('q');url.searchParams.set('partido',g.event);history.replaceState(null,'',url)
 if(g.preliminary)return;$('#game').value=idx
 $('#away').textContent=names[g.away]||g.away;$('#home').textContent=names[g.home]||g.home
 $('h1').classList.toggle('long',Math.max($('#away').textContent.length,$('#home').textContent.length)>6)
 $('#round').textContent='S16 · '+day(g.start);$('#when').textContent=time(g.start)+' MTY'
 $('#score').innerHTML=logo(g.away)+g.away+' '+g.pts[0].toFixed(1)+' <span>–</span> '+g.pts[1].toFixed(1)+' '+g.home+logo(g.home)
 $('#venue').textContent='Marcador proyectado · Media · '+g.stadium
 $('#book').href=ref('combinadas')
 for(let [i,id] of [[1,'props'],[2,'td'],[4,'box']])$('#'+id).href=ref('maestro','&panel='+i)
 $('#cut').textContent='Playdoit · '+g.cut+'. '+(g.historic?'Reconstrucción posterior con datos de prepartido.':'Corte previo. Los cambios de plantel pueden afectar la proyección.')
 scenes=[]
 const rows=data[g.event][0]
 for(const s of [1,-1])for(const t of [1,-1]){
  const n=rows.reduce((v,[a,b,k])=>v+((a-b+g.hand)*s>0&&(a+b-g.total)*t>0?k:0),0)
  scenes.push({n,label:(s===1?g.away:g.home)+' '+sig(g.hand*s)+' · '+(t===1?'Over ':'Under ')+g.total})
 }
 bySeat=scenes.flatMap((s,i)=>Array(s.n).fill(i))
 if(bySeat.length>10000||rows.reduce((v,r)=>v+r[2],0)!==10000)throw Error('Muestra incompleta')
 while(bySeat.length<10000)bySeat.push(4)
 colorMap=color.map(c=>['a0','bc','cf','e4','ff','ff'].map(alpha=>c+alpha))
 $('#scenes').replaceChildren(...scenes.map((s,i)=>{
  const b=document.createElement('button')
  b.style.setProperty('--tone',color[i])
  b.innerHTML='<span>'+s.label+'</span><strong>'+percent(s.n)+'</strong><small>'+count(s.n)+' partidos</small>'
  b.onclick=()=>{illuminate(focus===i?-1:i);if(width<750)canvas.scrollIntoView({block:'center',behavior:reduced?'instant':'smooth'})}
  return b
 }))
 t0=performance.now();illuminate(-1)
}
canvas.onpointerdown=e=>{pointer=[e.clientX,rotation,e.clientY];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(!pointer)return;rotation=pointer[1]+(e.clientX-pointer[0])*4/width;request()}
canvas.onpointercancel=()=>{pointer=null}
canvas.onpointerup=e=>{
 if(pointer&&Math.hypot(e.clientX-pointer[0],e.clientY-pointer[2])<5){
  const box=canvas.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top
  let dist=100,nearest=-1
  for(const [a,b,k] of visibleSeats){
   const d=(a-x)**2+(b-y)**2
   if(d<dist){dist=d;nearest=k}
  }
  illuminate(nearest===focus||nearest===4?-1:nearest)
 }
 pointer=null
}
$('#reset').onclick=()=>{rotation=initial;target=.73;$('#aerial').setAttribute('aria-pressed',false);illuminate(-1)}
$('#aerial').onclick=()=>{target=target===.73?Math.PI/2:.73;rotation=target===.73?initial:0;$('#aerial').setAttribute('aria-pressed',target!==.73);request()}
new ResizeObserver(resize).observe(canvas)
Promise.all(['seguimiento','trayectorias'].map(async f=>{const r=await fetch('./'+f+'.json',{cache:'no-store'});if(!r.ok)throw Error(f);return r.json()})).then(async ([d,z])=>{
 db=d;data=z
 try{const o=await fetch('./partidos.json',{cache:'no-store'});if(o.ok)archive=(await o.json()).games}catch{}
 try{const r=await fetch('./previas.json',{cache:'no-store'});if(r.ok)ahead=(await r.json()).games}catch{}

 $('#game').replaceChildren(...db.games.map((v,i)=>new Option(day(v.start)+' · '+v.away+' @ '+v.home,i)))
 $('#prev').onclick=()=>choose((idx+db.games.length-1)%db.games.length);$('#next').onclick=()=>choose((idx+1)%db.games.length);$('#game').onchange=e=>choose(+e.target.value)
 const params=new URL(location.href).searchParams
 if(params.get('q')){$('#q').value=params.get('q');search()}else choose(Math.max(0,[...db.games,...ahead].findIndex(v=>v.event===params.get('partido'))))
}).catch(()=>{$('#score').textContent='No se pudieron validar los datos.';$('#venue').textContent='Abre Cartelera o vuelve a cargar la página.'})

const city={NYG:'gigantes|giants|new york giants',DET:'detroit|leones',NYJ:'new york jets',ATL:'atlanta',TB:'tampa|tampa bay|bucs',CAR:'carolina|panteras',TEN:'tennessee|titanes',CLE:'cleveland',BAL:'baltimore|cuervos',LAC:'chargers',MIA:'miami|delfines',ARI:'arizona|cards',NO:'nueva orleans|new orleans|saints',NE:'patriotas|nueva inglaterra|new england',PIT:'pittsburgh|acereros',LV:'las vegas',SF:'san francisco|niners',KC:'kansas city|jefes',JAX:'jacksonville',DAL:'dallas|vaqueros',WSH:'was|washington',GB:'green bay|greenbay',BUF:'buffalo',CIN:'cincinnati',SEA:'seattle',LAR:'rams',PHI:'philadelphia|filadelfia',CHI:'chicago',HOU:'houston',MIN:'minnesota',IND:'indianapolis',DEN:'denver'}
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const iso=v=>new Date(v).toLocaleDateString('sv-SE',{timeZone:'America/Monterrey'})
const dateOf=v=>v.date||(v.start?iso(v.start):'')
const msg=d=>d?new Date(d+'T12:00:00Z').toLocaleDateString('es-MX',{day:'numeric',month:'long'}):'Fecha por confirmar'
const show=v=>v.toFixed(1)
const logo=team=>`<img loading="eager" alt="" class="crest" width="46" height="46" src="https://a.espncdn.com/i/teamlogos/nfl/500/${team.toLowerCase()}.png" onerror="this.hidden=true">`
function pricesPanel(f){
 const wings=[g.away,g.home]
 const list=g.props||f?.markets.filter(p=>['py','ry','yd'].includes(p.metric)&&p.side==='Over').map(p=>{
  const other=f.markets.find(q=>q.side==='Under'&&q.player===p.player&&q.metric===p.metric&&q.line===p.line)
  return {name:p.player,team:p.team,market:({py:'Pase',ry:'Carrera',yd:'Recepción'})[p.metric],line:p.line,odds:[p.odds,other?.odds],logs:p.all||[]}
 })||[]
 const early=g.event==='401873155',first=early?[[237,-278],[-110,-110],[-112,-108]]:null
 const row=(name,start,end)=>`<tr><td>${name}</td>${early?'<td>'+start+'</td>':''}<td>${end}</td></tr>`
 const fmt=(v,x)=>v+' ('+sig(x)+')'
 return `<section class="markets"><div><div class="kicker">Líneas de mercado</div><h2>Hándicap, ML y puntos</h2><p><a href="${g.link}">Playdoit ↗</a> · ${g.cut} · Partido completo</p>
 <table><thead><tr><th>Mercado</th>${early?'<th>~00:30</th>':''}<th>${early?'~23:00':'Corte previo'}</th></tr></thead><tbody>
 ${wings.map((t,i)=>row(t+' · Hándicap',early?fmt(i?'−6.0':'+6.0',first[1][i]):'',fmt(sig(i?-g.hand:g.hand),g.prices[1][i]))).join('')}
 ${wings.map((t,i)=>row(t+' · ML',early?sig(first[0][i]):'',sig(g.prices[0][i]))).join('')}
 ${['Over','Under'].map((s,i)=>row(s+' · Puntos',early?fmt('50.0',first[2][i]):'',fmt(show(g.total),g.prices[2][i]))).join('')}</tbody></table>
 <p><b>Movimiento de línea</b> · ${g.movement||'Solo se archivó una referencia de estas líneas. No se puede inferir el cambio ni el cierre.'}</p>
 ${early?'<p>Con NYG +6, perder por seis devolvía la apuesta. A +6.5, ese mismo margen cubre. Con 50 puntos, el Under pasó de devolución a acierto.</p>':''}</div>
 <div><div class="kicker">Mercado de jugadores</div><h2>Props del partido</h2><p>Yardas · Momios americanos · ${list.length} líneas</p>
 <div class="scroll-table"><table><thead><tr><th>Jugador</th><th>Línea</th><th>Over</th><th>Under</th></tr></thead><tbody>${list.map(p=>`<tr><td>${p.name}<small>${p.team} · ${p.market}</small></td><td>${p.line}</td><td>${sig(p.odds[0])}</td><td>${p.odds[1]?sig(p.odds[1]):'—'}</td></tr>`).join('')}</tbody></table></div>
 <p><a href="${ref('maestro','&panel=1')}">Proyección y últimos cinco ↗</a> · <a href="${ref('maestro','&panel=2')}">Touchdowns ↗</a></p>
 <p><b>Qué cambiaría la lectura</b> · ${f?.committee4R?.abogadoDiablo||'Si faltan St. Brown y Pacheco, el reparto puede cambiar. En la variante sin ambos y con menos peso de los últimos juegos, Jameson Williams pasa de 6.0 a 8.0 pases dirigidos de mediana. Confirma inactivos antes del inicio.'}</p>
 <p>${f?.markets?.filter(p=>p.status==='approved').map(p=>'Aprobación previa · '+p.label+' ('+sig(p.odds)+')').join(' · ')||'Sin selecciones aprobadas en este corte.'}</p></div></section>`
}
function readMatch(){
 const f=archive.find(v=>v.links?.["ESPN · previa"]?.endsWith("/"+g.event))
 const target=$("#reading"),[a,b]=g.pts;target.hidden=false
 const key=i=>[g.away,g.home][i]
 const averages=(i,part)=>{const list=g.hist[key(i)];return show(list.reduce((s,y)=>s+y[part],0)/list.length)}
 const team=i=>`<article>${logo(key(i))}<small>${i?'Local':'Visitante'} / ${names[key(i)]}</small><h3>${key(i)} · ${show(g.pts[i])}</h3><div class="meter"><i style="width:${g.win[i*2]*100}%"></i></div><b>Gana en ${show(100*g.win[i*2])}%</b><p>${averages(i,0)} a favor y ${averages(i,1)} en contra en ${g.hist[key(i)].length} partidos.</p></article>`
 const gap=Math.abs(a-b),final=g.start&&Date.parse(g.start)<Date.now()
 target.innerHTML=`${g.preliminary?'<div class="kicker">Preliminar · Semana '+g.week+' / '+msg(g.date)+'</div><h2>'+names[g.away]+' @ '+names[g.home]+'</h2>':''}
 <div class="brief">${team(0)}${team(1)}<article><small>Distribución del marcador</small><h3>${show(a+b)} puntos</h3><b>Total P50 · ${show(g.bands[1])}</b><p>P10–P90 de ${show(g.bands[0])} a ${show(g.bands[2])} · Empate ${(100*g.win[1]).toFixed(2)}%</p></article></div>
 <div class="kicker">Análisis de partido</div><p><b>${gap<.05?'Margen medio cercano a cero':(a>b?g.away:g.home)+' por '+show(gap)+' puntos de media'}.</b> ${g.preliminary?'Proyección inicial de 10,000 simulaciones. La frecuencia de victoria de '+g.away+' va de '+show(100*g.awayRange[0])+'% a '+show(100*g.awayRange[1])+'% al variar el ajuste. Corte deportivo en la semana 15. Faltan juegos recientes, lesiones y roles de titulares. Sin evaluación de mercados.':g.historic?(f?.committee4R?.cuantitativo||'Lectura externa archivada antes del partido. '+g.intro):g.intro}</p>
 ${g.preliminary?'<p><a href="https://www.espn.com/nfl/game/_/gameId/'+g.event+'">Calendario ESPN ↗</a> · <a href="https://github.com/nflverse/nflverse-data/releases">Datos nflverse ↗</a> · <a href="./estadio.html">Volver a la semana 16</a></p>':'<p><a href="'+ref('maestro')+'">Análisis completo ↗</a> · <a href="'+ref('tipsters')+'">Ver fuentes y analistas ↗</a> · <a href="'+g.injury+'">Reporte de lesiones ↗</a> · '+(final?'Corte archivado':'Previa')+'</p>'}${g.preliminary?'<p>Sin precios ni props verificados para esta previa.</p>':pricesPanel(f)}`
}
function search(){
 const list=[...db.games,...ahead],query=norm($('#q').value),str=' '+query+' '
 const hit=k=>str.includes(' '+k+' ')
 const tags=Object.keys(city).filter(t=>[t.toLowerCase(),names[t].toLowerCase(),...city[t].split('|')].some(hit))
 const wk=query.match(/(?:semana|week|s) *(1[678])/)
 const when=hit('manana')?iso(Date.now()+86400000):hit('hoy')?iso(Date.now()):null
 const dayMatch=query.match(/\b(\d{1,2}) (?:de )?(dic(?:iembre)?|ene(?:ro)?)\b/)
 const findDate=dayMatch?(dayMatch[2].startsWith('dic')?'2026-12-':'2027-01-')+dayMatch[1].padStart(2,'0'):when
 const fits=list.filter(v=>{
  if(wk&&(v.week||16)!==+wk[1]||findDate&&dateOf(v)!==findDate)return false
  if(tags.length)return tags.every(t=>[v.away,v.home].includes(t))
  if(findDate||wk||hit('todos'))return true
  const players=[...(v.qb||[]),...(v.props||[]).map(t=>t.name),...(v.td||[]).map(t=>t.name),...db.tips.filter(t=>t.event===v.event).map(t=>t.target)]
  return players.some(n=>n&&norm(n).length>4&&(hit(norm(n))||hit(norm(n).split(' ').pop())))
 })
 const a=$('#answers')
 if(fits.length===1){
  const q=fits[0];choose(list.indexOf(q))
  if(!q.preliminary&&/\b(props?|boxscore|box score|td|touchdowns?)\b/.test(query)){
   const panel=/\btd|touchdown/.test(query)?2:/box/.test(query)?4:1
   location.assign(ref('maestro','&panel='+panel))
  }
  return
 }
 $('.lab').hidden=$('.poster').hidden=$('.more').hidden=$('#reading').hidden=true
 a.hidden=false;a.replaceChildren()
 const url=new URL(location.href);url.searchParams.delete('partido');url.searchParams.delete('q');history.replaceState(null,'',url)
 const title=document.createElement('h2');title.textContent=fits.length?'Elige el partido':'Sin análisis publicado para ese cruce';a.append(title)
 const help=document.createElement('p');help.textContent=fits.length?'Juegos con simulación o previa preliminar.':'Prueba con los dos equipos, otra fecha o una semana. Opciones disponibles';a.append(help)
 for(const v of fits.length?fits:list.slice(0,5)){
  const b=document.createElement('button');b.textContent=v.away+' @ '+v.home+' · S'+(v.week||16)+' · '+msg(dateOf(v));b.onclick=()=>choose(list.indexOf(v));a.append(b)
 }
}
$('#query').onsubmit=e=>{e.preventDefault();if(db)search()}
