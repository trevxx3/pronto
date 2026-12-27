#!/usr/bin/env python3
"""ProBot 5.2, revisión NFL. Precios posteriores a las distribuciones deportivas."""
from __future__ import annotations

import json
import math
import random
import statistics
from dataclasses import dataclass, field, asdict
from datetime import datetime
from typing import Dict, List, Literal, Optional, Tuple


# =============================================================================
# 1. UTILIDADES DE MOMIOS Y PROBABILIDAD
# =============================================================================

def american_to_implied_prob(odds: int) -> float:
    """Convierte momio americano (ej. -115, +140) a probabilidad implícita (0..1)."""
    if abs(odds) < 100:
        raise ValueError("El momio americano debe tener magnitud de 100 o más.")
    if odds < 0:
        return abs(odds) / (abs(odds) + 100.0)
    return 100.0 / (odds + 100.0)


def american_to_decimal(odds: int) -> float:
    """Convierte momio americano a momio decimal europeo."""
    if odds < 0:
        return 1.0 + (100.0 / abs(odds))
    return 1.0 + (odds / 100.0)


def remove_vig_two_way(odds_a: int, odds_b: int) -> Tuple[float, float]:
    """Elimina el margen (vig/jugo) de un mercado de 2 vías para hallar probabilidades justas."""
    pa = american_to_implied_prob(odds_a)
    pb = american_to_implied_prob(odds_b)
    total = pa + pb
    return pa / total, pb / total


def quarter_kelly_units(
    true_prob: float,
    american_odds: int,
    kelly_fraction: float = 0.25,
    bankroll_units: float = 100.0,
    min_units: float = 0.0,
    max_units: float = 2.0,
) -> float:
    """
    Calcula stake con Quarter-Kelly (0.25x) expresado en unidades y acotado a [0u, 2.0u].
    Si no hay ventaja positiva, retorna 0.0.
    """
    dec = american_to_decimal(american_odds)
    b = dec - 1.0
    q = 1.0 - true_prob
    full_kelly = (b * true_prob - q) / b
    if full_kelly <= 0:
        return 0.0
    raw_units = full_kelly * kelly_fraction * bankroll_units
    # Redondeo práctico a pasos de 0.25u dentro de los límites de protección de banca
    clamped = max(min_units, min(max_units, raw_units))
    return math.floor(clamped * 4) / 4.0


# =============================================================================
# 2. MODELOS DE DATOS
# =============================================================================

@dataclass
class PlayerPropInput:
    player: str
    team: str
    position: Literal["QB", "RB", "WR", "TE"]
    market: str                     # ej. "Rushing Yards", "Receptions", "Passing Yards", "Anytime TD"
    side: Literal["Over", "Under"]
    line: float                     # ej. 74.5, 4.5, 0.5
    book_odds: int                  # Momio en Playdoit / TeamMéxico (ej. -115, +135)
    vegas_fair_prob: Optional[float]          # Probabilidad implícita justa de consenso Vegas (0..1)
    season_logs: List[float]        # Game logs reales con el QB actual
    dist_type: Literal["lognormal", "poisson"] = "lognormal"
    matchup_multiplier: float = 1.0 # Ajuste por rival/clima (ej. 1.05 favorable, 0.92 viento >= 15mph)
    team_spread: float = 0.0        # Spread del equipo del jugador (positivo = underdog, ej. +6.5)
    notes: str = ""


@dataclass
class PropEvaluation:
    player: str
    team: str
    position: str
    market: str
    side: str
    line: float
    book_odds: int
    season_median: float
    l5_median: float
    season_hit_rate: float
    l5_hit_rate: float
    sim_prob: float
    vegas_prob: Optional[float]
    shrunk_prob: Optional[float]
    book_implied_prob: float
    edge: Optional[float]
    kelly_units: float
    tier: Literal["Tier A", "Tier B", "Veto", "Revisión"]
    score_100: Optional[int]
    veto_reasons: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)
    season_logs: List[float] = field(default_factory=list)
    push_prob: float = 0.0
    loss_prob: float = 0.0
    ev: Optional[float] = None


@dataclass
class GameSideInput:
    away_team: str
    home_team: str
    away_proj_pts: float
    home_proj_pts: float
    spread_home: float              # ej. -3.5 si local es favorito por 3.5
    total_line: float               # ej. 45.5
    odds_home_ml: int
    odds_away_ml: int
    odds_home_spread: int = -110
    odds_away_spread: int = -110
    odds_over: int = -110
    odds_under: int = -110
    team_sd: float = 10.2           # Desviación estándar típica NFL por equipo
    wind_mph: float = 0.0
    is_dome: bool = False


# =============================================================================
# 3. SIMULADORES MONTE CARLO (10,000 ITERACIONES)
# =============================================================================

def _poisson_sample(lam: float, rng: random.Random) -> int:
    """Genera una muestra aleatoria Poisson(lam) mediante el algoritmo de Knuth."""
    if lam <= 0:
        return 0
    L = math.exp(-lam)
    k = 0
    p = 1.0
    while p > L:
        k += 1
        p *= rng.random()
    return k - 1


def draws(prop, n_sims=10000, seed=2026):
    logs = prop.season_logs
    if not logs or n_sims < 1 or prop.matchup_multiplier <= 0 or not all(map(math.isfinite,logs)):
        raise ValueError("Se requieren observaciones reales y un factor positivo.")
    rng = random.Random(seed)
    if prop.dist_type == 'poisson':
        if min(logs)<0: raise ValueError("Conteos negativos")
        rate=statistics.mean(logs)*prop.matchup_multiplier
        return [_poisson_sample(rate,rng) for _ in range(n_sims)]
    if prop.dist_type != 'lognormal': raise ValueError("Distribución desconocida")
    pos=[x for x in logs if x>0]
    non=[x for x in logs if x<=0]
    if not pos: return rng.choices(non,k=n_sims)
    mu=math.log(statistics.median(pos)*prop.matchup_multiplier)
    sigma=min(.85,max(.18,statistics.stdev(map(math.log,pos)) if len(pos)>1 else .35))
    return [rng.choice(non) if rng.random()<len(non)/len(logs) else
            max(1,round(rng.lognormvariate(mu,sigma))) for _ in range(n_sims)]

def settle(samples,line,side='Over'):
    if side not in ('Over','Under'): raise ValueError('Lado desconocido')
    sign=1 if side=='Over' else -1
    wins=sum(1 for x in samples if sign*(x-line)>0)
    pushes=sum(1 for x in samples if x==line)
    return tuple(x/len(samples) for x in (wins,pushes,len(samples)-wins-pushes))

def price(win,push,odds,fair=None,w=.45):
    """Probabilidades ajustadas condicionales a que el contrato se liquide."""
    imp=american_to_implied_prob(odds)
    if not 0<=w<=1 or fair is not None and not 0<fair<1: raise ValueError("Consenso inválido")
    if push>=1:return None,None,None,None
    raw=win/(1-push)
    if fair is None:return raw,None,None,None
    final=(1-w)*raw+w*fair
    return raw,final,final-imp,(1-push)*(final/imp-1)

def simulate_player_prop(prop,n_sims=10000,seed=2026):
    v=draws(prop,n_sims,seed)
    return settle(v,prop.line,prop.side)[0],statistics.median(v),statistics.mean(v)

def simulate_game_10k(game,n_sims=10000,seed=2026,*,scores):
    # Las parejas provienen del muestreo conjunto por mitades y prórroga en modelo.py.
    if len(scores)!=n_sims or any(a<0 or b<0 or a!=int(a) or b!=int(b) for a,b in scores):
        raise ValueError('Se requieren pares enteros de puntos visitante/local de cada corrida.')
    m=[int(b)-int(a) for a,b in scores]
    t=[int(b)+int(a) for a,b in scores]
    hw,tie,aw=settle(m,0)
    hc,push,ac=settle(m,-game.spread_home)
    ov,refund,un=settle(t,game.total_line)
    return dict(n_sims=n_sims,away_win_prob=aw,home_win_prob=hw,tie_prob=tie,
                home_cover_prob=hc,away_cover_prob=ac,spread_push_prob=push,
                over_prob=ov,under_prob=un,total_push_prob=refund,
                median_home_margin=statistics.median(m),median_total=statistics.median(t))

def is_pass_yards(p):
    return p.position=='QB' and p.market.strip().casefold() in {
        'passing yards','pass yards','qb pass yards','yardas de pase','passing_yards','pass yds','passing yds'}

class ProBotEngineV52:
    def __init__(self,shrinkage_weight=.45,n_sims=10000):
        self.shrinkage_weight=shrinkage_weight
        self.n_sims=n_sims

    def evaluate_prop(self,prop,*,samples=None,seed=2026):
        logs=prop.season_logs
        recent=logs[-5:]
        if not logs: raise ValueError('Sin muestra comparable')
        if samples is None:samples=draws(prop,self.n_sims,seed)
        if len(samples)!=self.n_sims:raise ValueError('Muestra incompleta')
        med,med5=map(statistics.median,[logs,recent])
        hr,hr5=[settle(v,prop.line,prop.side)[0] for v in (logs,recent)]
        win,push,loss=settle(samples,prop.line,prop.side)
        raw,adj,edge,ev=price(win,push,prop.book_odds,prop.vegas_fair_prob,self.shrinkage_weight)
        imp=american_to_implied_prob(prop.book_odds)
        veto=[];notes=[]
        if is_pass_yards(prop) and prop.side=='Under':
            if prop.line<175.5 and prop.team_spread>=4.5:veto.append('Piso de yardas de pase del QB no favorito.')
            if med5>prop.line:veto.append('Mediana reciente de pase superior a la línea.')
        if max(logs)<=0:veto.append('Sin producción positiva en la muestra.')
        if raw is None:veto.append('Todas las corridas se devuelven.')
        if prop.book_odds < -135:notes.append('El precio impide Tier A.')
        if raw is not None and raw-imp>.12:notes.append('Revisar diferencia bruta superior a 12 pp.')
        if edge is not None and edge<.025:veto.append('Ventaja ajustada inferior a 2.5 pp.')
        if adj is None:notes.append('Falta consenso externo a la misma línea.')
        if len(logs)<5:notes.append('Menos de cinco partidos comparables.')
        sign=1 if prop.side=='Over' else -1
        both=min(hr,hr5)>=imp+.05 and all(sign*(x-prop.line)>0 for x in (med,med5))
        if veto:tier='Veto'
        elif adj is None or len(logs)<5:tier='Revisión'
        elif edge>=.045 and both and -135<=prop.book_odds<=130 and 'td' not in prop.market.lower():tier='Tier A'
        else:tier='Tier B'
        return PropEvaluation(prop.player,prop.team,prop.position,prop.market,prop.side,
          prop.line,prop.book_odds,med,med5,hr,hr5,win,prop.vegas_fair_prob,adj,imp,edge,
          0,tier,None,veto,notes,logs,push,loss,ev)

    @staticmethod
    def validate_card_anticorrelation(evals):
        warnings=[]
        for e in evals:
            if e.tier not in ('Tier A','Tier B') or not is_pass_yards(e) or e.side!='Under':continue
            if len({x.player for x in evals if x.team==e.team and x.position in ('WR','TE')
                    and x.side=='Over' and x.tier in ('Tier A','Tier B')})>=2:
                msg=f'{e.team} · Under de pase incompatible con dos receptores al alza.'
                e.tier='Veto';e.kelly_units=0;e.veto_reasons.append(msg);warnings.append(msg)
        return warnings

def check_card(rows):
    chosen=[e for e in rows if e['status']=='approved']
    def reject(p,r):
        p.update(status='vetoed',tier='Veto',units=0,note=r)
        p['vetoReasons'].append(r)
    seen=set()
    for p in sorted(chosen,key=lambda a:a['edgePct'] or 0,reverse=True):
        k=(p['player'],p['metric']) if p['position'] else (p['metric'],p['team'] if p['metric']=='tt' else '')
        if k in seen:reject(p,'Contrato duplicado o lado opuesto.')
        else:seen.add(k)
    for p in chosen:
        if p['status']!='approved':continue
        if p['metric']=='py' and p['side']=='Under' and len({r['player'] for r in chosen if
            r['status']=='approved' and r['position'] in ('WR','TE') and r['team']==p['team'] and r['side']=='Over'})>=2:
            reject(p,'Under de pase incompatible con dos receptores al alza.')
        if p['metric']=='total' and p['side']=='Under':
            dog=next((r for r in rows if r['metric']=='spread' and r['line']>=4.5),None)
            if dog and (dog['ev'] is None or dog['ev']>p['ev']):
                reject(p,'Falta validar el hándicap amplio o resulta preferible al Under.')
    if sum(p['status']=='approved' for p in rows)>3:raise ValueError('Máximo de tres por partido.')

def build_partidos_json(slate_title,games,updated):
    picks=[]
    for game in games:
        if not game['boxScoreP50'] or not game['committee4R'] or not game['markets']:
            raise ValueError('Ficha incompleta')
        check_card(game['markets'])
        if not game.get('probot') or game.get('sim',{}).get('n_sims')!=10000 or not all(k in game for k in ('form','report','injuries','links','tip','external','qn','qb')):
            raise ValueError('Faltan la distribución del partido o sus antecedentes.')
        if not {'ml','total','spread'} <= {x['metric'] for x in game['markets']}:raise ValueError('Faltan mercados principales.')
        for m in game['markets']:
            if m['status'] not in ('approved','watch','vetoed') or not m['note']:raise ValueError('Decisión sin motivo')
            if m['simProb'] is None and m['status']!='vetoed':raise ValueError('Muestra insuficiente')
            if m['simProb'] is not None:
                counts=m['distribution']
                if sum(n for x,n in counts)!=10000 or any(n<=0 for x,n in counts):raise ValueError('Histograma incompleto')
                sign=1 if m['side']=='Over' else -1
                w=sum(n for x,n in counts if sign*(x-m['cut'])>0)/100
                p=sum(n for x,n in counts if x==m['cut'])/100
                if abs(w-m['simProb'])>.006 or abs(p-m['push'])>.006 or abs(100-w-p-m['loss'])>.006:raise ValueError('Liquidación inconsistente')
                if abs(100*american_to_implied_prob(m['odds'])-m['impProb'])>.006:raise ValueError('El momio cambió')
            if m['status']=='approved':
                if not m.get('verified') or not m.get('ref') or len(m['ref']['books'])<2 or m['low']<m['impProb']+2.49:
                    raise ValueError('Validar precio, consenso y sensibilidad')
                if m['position'] and (len(m['logs'])<5 or max(m['logs'])<=0):raise ValueError('Base insuficiente')
                if m['metric']=='py' and m['side']=='Under':
                    handicap=game['spreadHome']*(1 if m['team']==game['home'] else -1)
                    if (m['line']<175.5 and handicap>=4.5) or statistics.median(m['logs'][-5:])>m['line']:raise ValueError('Piso QB')
                if m['tier']=='Tier A':
                    if m['edgePct']<4.5 or m['metric']=='td': raise ValueError('Nivel A sin sustento')
                    for logs in (m['logs'],m['logs'][-5:]):
                        if not logs or sign*(statistics.median(logs)-m['cut'])<=0 or 100*settle(logs,m['cut'],m['side'])[0]<m['impProb']+4.99:raise ValueError('Doble filtro insuficiente')

            if m['gameId']!=game['id']: raise ValueError('Partido equivocado')
            if m['status']=='approved' and (m['edgePct'] is None or m['edgePct']<2.5 or m['vetoReasons'] or
                m['tier'] not in ('Tier A','Tier B') or (m['tier']=='Tier A' and not -135<=m['odds']<=130)):
                raise ValueError('Aprobación inconsistente')
            picks.append(m)
    if not picks or len({p['id'] for p in picks})!=len(picks):raise ValueError('Faltan fichas o hay claves repetidas.')
    picks.sort(key=lambda p:({'approved':0,'watch':1,'vetoed':2}[p['status']],-float(p['edgePct'] or 0)))
    return dict(engine='ProBot 5.2 · Pronto',schema='pronto-nfl-52',slateTitle=slate_title,updatedAt=updated,
                games=games,picks=picks)

if __name__=='__main__':
    import argparse,pathlib
    cli=argparse.ArgumentParser(description='Validar y compilar una jornada evaluada. Nunca carga ejemplos.')
    cli.add_argument('jornada',type=pathlib.Path)
    cli.add_argument('-o',type=pathlib.Path,default=pathlib.Path(__file__).with_name('partidos.json'))
    args=cli.parse_args()
    data=json.loads(args.jornada.read_text())
    output=build_partidos_json(data['slateTitle'],data['games'],data['updatedAt'])
    if 'picks' in data and data['picks']!=output['picks']:raise ValueError('La lista de fichas y los juegos difieren. Regenerar desde las evaluaciones.')
    tmp=args.o.with_suffix('.json.tmp')
    tmp.write_text(json.dumps(output,ensure_ascii=False,allow_nan=False,separators=(',',':')))
    tmp.replace(args.o)
