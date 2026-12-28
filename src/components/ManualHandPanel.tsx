import {nextSessionConfig} from '../engine/session'
import {PracticeTable} from './PracticeTable'
import {seededRandom} from '../engine/partialEquity'
import {HandReview,type Checkpoint} from './HandReview'
import {OpponentSetup} from './OpponentSetup'
import {DecisionCoach} from './DecisionCoach'
import {useEffect,useRef,useState} from 'react'
import {beginHand,actHand,type ManualHand} from '../engine/manualHand'
import {actorLegal,runBots,botStyles,callOdds,opponentPrompt,type BotStyle,type BotMove,type BotOverrides} from '../engine/bots'
import type {CardCode} from '../engine/cards'
import {pot,type Action} from '../engine/betting'
import {seatName,type Scenario} from '../engine/scenario'
export function ManualHandPanel({scenario}:{scenario:Scenario}){
 const [continuous,setContinuous]=useState(true)
 const [rebuy,setRebuy]=useState(200)
 const [handNumber,setHandNumber]=useState(0)
 const [added,setAdded]=useState(0)
 const [pace,setPace]=useState(650)
 const [paused,setPaused]=useState(false)
 const [seed,setSeed]=useState('')
 const [activeSeed,setActiveSeed]=useState<number|null>(null)
 const random=useRef<()=>number>(Math.random)
 const [hand,setHand]=useState<ManualHand|null>(null)
 const [amount,setAmount]=useState(2)
 const [error,setError]=useState('')
 const [style,setStyle]=useState<BotStyle>('Balanced')
 const [overrides,setOverrides]=useState<BotOverrides>({})
 const [manual,setManual]=useState(false)
 const [checkpoints,setCheckpoints]=useState<Checkpoint[]>([])
 const [history,setHistory]=useState<BotMove[]>([])
 function continueBots(next:ManualHand,prior:BotMove[]){setHand(next);setAmount(actorLegal(next.betting)?.min??0);setHistory(prior)}
 useEffect(()=>{
  if(manual||paused||!hand||hand.result||hand.betting.actorId===null||hand.betting.actorId===hand.scenario.heroId)return
  const timer=window.setTimeout(()=>{
   try{
    const result=runBots(hand,style,random.current,pace===0?100:1,overrides)
    setHand(result.hand);setHistory(prev=>[...prev,...result.moves]);setAmount(actorLegal(result.hand.betting)?.min??0)
   }catch(e){setError(String(e));setPaused(true)}
  },pace)
  return ()=>window.clearTimeout(timer)
 },[hand,manual,paused,pace,style,overrides])

 const start=()=>{try{const n=seed.trim()===''?Math.floor(Math.random()*4294967296):Number(seed);if(!Number.isInteger(n)||n<0||n>4294967295)throw Error('Seed must be an unsigned 32-bit integer');random.current=seededRandom(n);continueBots(beginHand(scenario,random.current),[]);setActiveSeed(n);setHandNumber(1);setAdded(0);setPaused(false);setCheckpoints([]);setError('')}catch(e){setError(String(e))}}
 const nextDeal=()=>{try{
 if(!hand)return
 const next=nextSessionConfig(hand,rebuy)
 const n=Math.floor(random.current()*4294967296)
 random.current=seededRandom(n)
 continueBots(beginHand(next.scenario,random.current),[])
 setActiveSeed(n);setHandNumber(v=>v+1);setAdded(v=>v+next.added);setCheckpoints([]);setPaused(false);setError('')
 }catch(e){setError(String(e))}}
 const act=(action:Action,n=0)=>{try{if(hand&&hand.betting.actorId!==null){const id=hand.betting.actorId;const move={id,action,amount:action==='call'?(actorLegal(hand.betting)?.call??0):n,street:hand.betting.street,potBefore:pot(hand.betting),board:hand.scenario.board.filter((c):c is CardCode=>c!==null)};const next=actHand(hand,id,action,n,random.current);continueBots(next,[...history,move]);if(id===hand.scenario.heroId)setCheckpoints(prev=>[...prev,{hand,history,chosen:move,style,overrides}])}setError('')}catch(e){setError(String(e))}}
 const state=hand?.betting
 const actor=state?.actorId
 const legal=state&&!hand?.result&&(manual||actor===hand?.scenario.heroId)?actorLegal(state):null
 const odds=state&&legal?callOdds(state):null
 const lastOpponent=history.filter(m=>m.id!==hand?.scenario.heroId).at(-1)
 return <section className="analysis-section practice-panel"><h2>Play a practice hand</h2><p>Independent simulated hand using current seat, blind and stack settings. Play against simple randomized bots, or switch to visible-card manual practice. Bots use legal sizes, their own hand and public board heuristics; they never inspect other private cards. Start a new session from table setup, or continue with settled stacks and a rotating dealer. Sandbox cards and ranges are ignored.</p><div className="control-row"><label><input type="checkbox" checked={manual} onChange={e=>{setManual(e.target.checked);setHand(null);setHistory([]);setCheckpoints([])}}/> Manual mode</label><label>Bot style <select disabled={!!hand&&!hand.result} value={style} onChange={e=>setStyle(e.target.value as BotStyle)}>{botStyles.map(s=><option key={s}>{s}</option>)}</select></label><label>Practice seed <input type="number" min={0} max={4294967295} value={seed} placeholder="Random" onChange={e=>setSeed(e.target.value)}/></label><label><input type="checkbox" checked={continuous} onChange={e=>setContinuous(e.target.checked)}/> Continuous session</label>{continuous&&<label>Opponent rebuy (0 = leave) <input type="number" min={0} max={1000000000} value={rebuy} onChange={e=>setRebuy(Number(e.target.value))}/></label>}<button type="button" onClick={start}>{hand?'Start new session':'Deal first hand'}</button></div>
 {!manual&&<OpponentSetup scenario={scenario} style={style} overrides={overrides} onChange={setOverrides} disabled={!!hand&&!hand.result}/>}
 {hand&&state&&<><div className="practice-layout"><div className="practice-main"><p>Hand {handNumber} · Opponent rebuys added: {added} chips · Seed: {activeSeed} <button type="button" onClick={()=>setSeed(String(activeSeed))}>Reuse seed</button> · Same setup and actions reproduce the hand.</p><PracticeTable key={activeSeed} hand={hand} history={history} manual={manual} focusId={legal&&!manual?lastOpponent?.id:undefined}/>
 {!manual&&<div className="control-row"><label>Opponent speed <select value={pace} onChange={e=>setPace(Number(e.target.value))}><option value={1200}>Slow</option><option value={650}>Normal</option><option value={200}>Fast</option><option value={0}>Instant</option></select></label><button type="button" onClick={()=>setPaused(v=>!v)}>{paused?'Resume':'Pause'}</button>{paused&&!hand.result&&actor!==hand.scenario.heroId&&<button type="button" onClick={()=>{try{const r=runBots(hand,style,random.current,1,overrides);continueBots(r.hand,[...history,...r.moves])}catch(e){setError(String(e))}}}>Next opponent action</button>}</div>}
 <p role="status" className="practice-event">{history.length?(()=>{const m=history[history.length-1];return m.street+' · '+seatName(hand.scenario,m.id)+' '+m.action+(m.amount?' '+m.amount:'')+(m.street!==state.street?' → '+state.street:'')})():'Blinds posted · cards dealt'}</p>
 {legal&&<div className="control-row practice-actions" role="group" aria-label="Legal poker actions"><button type="button" onClick={()=>act('fold')}>Fold</button><button type="button" onClick={()=>act(legal.check?'check':'call')}>{legal.check?'Check':'Call '+legal.call}</button>{legal.min!==null&&legal.max!==null&&<><label>Additional chips ({legal.min}–{legal.max}) <input type="number" min={legal.min} max={legal.max} value={amount} onChange={e=>setAmount(Number(e.target.value))}/></label><button type="button" disabled={!Number.isSafeInteger(amount)||amount<legal.min||amount>legal.max} onClick={()=>act(legal.aggressive,amount)}>{legal.aggressive}</button><button type="button" onClick={()=>setAmount(legal.min!)}>Min</button><button type="button" onClick={()=>setAmount(Math.round((legal.min!+legal.max!)/2))}>Mid</button><button type="button" onClick={()=>act(legal.aggressive,legal.max!)}>Pot / max</button></>}</div>}
 </div><aside className="practice-coaching"><h3>Table coach</h3>
 {odds&&<p>Call {odds.call} into {odds.pot}: {(odds.threshold*100).toFixed(1)}% immediate break-even equity assuming the whole pot is eligible and no further betting. Side pots and future action can change this.</p>}
 {lastOpponent&&!hand.result&&<p><strong>Think about {seatName(hand.scenario,lastOpponent.id)}’s {lastOpponent.action}:</strong> {opponentPrompt(lastOpponent)} These are possibilities, not inferred probabilities.</p>}
 {legal&&!manual&&actor===hand.scenario.heroId&&<DecisionCoach hand={hand} style={style} history={history} overrides={overrides}/>}

 {!legal&&!hand.result&&<p>Watch the opponents act. Coaching resumes on your turn.</p>}</aside></div>
 <details><summary>Action history ({history.length})</summary>{history.map((m,i)=><p key={i}>{m.street} · {seatName(hand.scenario,m.id)} · {m.action} {m.amount||''}</p>)}</details>
 {hand.result&&continuous&&<div className="practice-next"><button type="button" onClick={nextDeal}>Deal next hand</button><span>Continue with final stacks and rotate the dealer. Review this hand before continuing.</span></div>}
 {hand.result&&<HandReview checkpoints={checkpoints} originalStack={hand.result.players.find(p=>p.id===hand.scenario.heroId)!.stack}/>}
 {hand.result&&<section><h3>Hand complete</h3>{hand.result.awards.map((p,i)=><p key={i}>{i===0?'Main pot':'Side pot '+i}: {p.amount} → {p.winners.map(id=>seatName(hand.scenario,id)).join(', ')}</p>)}{hand.result.players.map(p=><p key={p.id}>{seatName(hand.scenario,p.id)}: payout {p.payout}, final stack {p.stack}</p>)}</section>}</>}
 {error&&<p role="alert">{error}</p>}</section>
}
