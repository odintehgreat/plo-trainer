import {aggressiveSizePreview,potSizingPresets} from '../engine/potSizing'
import {capturePrediction,type ResponseRow,type PredictionSettings} from '../engine/predictionCalibration'
import {PredictionCalibration} from './PredictionCalibration'
import {decisionFeedback} from '../engine/decisionFeedback'
import {strategicPreflopPreference} from '../engine/premiumPreflopAdvice'
import {recommendAction} from '../engine/actionRecommendation'
import {observedSizing} from '../engine/sizingStats'
import {hudStats} from '../engine/hudStats'
import {HudStats} from './HudStats'
import {LearningJournal,recordPrediction,recordFeedback} from './LearningJournal'
import {DecisionQuiz} from './DecisionQuiz'
import {SessionAnalytics} from './SessionAnalytics'
import {parseSession,sessionKey,sessionStats,type ArchivedHand,type SavedSession} from '../engine/sessionArchive'
import {nextSessionConfig,autoDealReady,AUTO_DEAL_DELAY_MS} from '../engine/session'
import {PracticeTable} from './PracticeTable'
import {CallPrice} from './SidePotCoach'
import {projectCall} from '../engine/callProjection'
import {ChipDisplayContext} from './ChipDisplayContext'
import {displayChips,type ChipUnit} from '../engine/chipDisplay'
import {seededRandom} from '../engine/partialEquity'
import {HandReview,type Checkpoint} from './HandReview'
import {OpponentSetup} from './OpponentSetup'
import {DecisionCoach} from './DecisionCoach'
import {useCallback,useEffect,useEffectEvent,useRef,useState} from 'react'
import {beginHand,actHand,type ManualHand} from '../engine/manualHand'
import {actorLegal,runBots,botStyles,type BotStyle,type BotMove,type BotOverrides} from '../engine/bots'
import type {CardCode} from '../engine/cards'
import {pot,type Action} from '../engine/betting'
import {seatName,type Scenario} from '../engine/scenario'
export function ManualHandPanel({scenario,active=true}:{scenario:Scenario;active?:boolean}){
 const [unit,setUnit]=useState<ChipUnit>(()=>{try{return localStorage.getItem('plometry.displayUnit')==='bb'?'bb':'chips'}catch{return 'chips'}})
 const [saved]=useState(()=>{try{return parseSession(localStorage.getItem(sessionKey))}catch{return null}})
 const [estimates,setEstimates]=useState<{key:string;rows:ResponseRow[];settings?:PredictionSettings}>({key:'',rows:[]})
 const [responseFocus,setResponseFocus]=useState<number|null>(null)
 const [quiz,setQuiz]=useState(false)
 const [revealing,setRevealing]=useState(!!saved?.hand.result)
 const [archive,setArchive]=useState<ArchivedHand[]>(saved?.archive??[])
 const [storageError,setStorageError]=useState('')
 const [continuous,setContinuous]=useState(saved?.continuous??true)
 const [autoDeal,setAutoDeal]=useState(saved?.autoDeal??false)
 const [visible,setVisible]=useState(()=>document.visibilityState==='visible')
 const [reviewOpen,setReviewOpen]=useState(false)
 const dealt=useRef<ManualHand|null>(null)
 useEffect(()=>{const update=()=>setVisible(document.visibilityState==='visible');document.addEventListener('visibilitychange',update);return ()=>document.removeEventListener('visibilitychange',update)},[])
 const [rebuy,setRebuy]=useState(saved?.rebuy??200)
 const [handNumber,setHandNumber]=useState(saved?.number??0)
 const [added,setAdded]=useState(saved?.added??0)
 const [pace,setPace]=useState(650)
 const [paused,setPaused]=useState(!!saved)
 const [seed,setSeed]=useState('')
 const [activeSeed,setActiveSeed]=useState<number|null>(saved?.seed??null)
 const random=useRef(seededRandom(saved?.cursor??0))
 const [hand,setHand]=useState<ManualHand|null>(saved?.hand??null)
 const [amount,setAmount]=useState(saved?actorLegal(saved.hand.betting)?.min??0:2)
 const [error,setError]=useState('')
 const [style,setStyle]=useState<BotStyle>(saved?.style??'Balanced')
 const [overrides,setOverrides]=useState<BotOverrides>(saved?.overrides??{})
 const [manual,setManual]=useState(saved?.manual??false)
 const [checkpoints,setCheckpoints]=useState<Checkpoint[]>(saved?.checkpoints??[])
 const [history,setHistory]=useState<BotMove[]>(saved?.history??[])
 useEffect(()=>{
 try{
 if(!hand||activeSeed===null){localStorage.removeItem(sessionKey);return}
 const snapshot:SavedSession={version:1,hand,history,checkpoints,archive,cursor:random.current.snapshot(),seed:activeSeed,number:handNumber,added,style,overrides,manual,continuous,rebuy,autoDeal}
 localStorage.setItem(sessionKey,JSON.stringify(snapshot))
 }catch{setStorageError('Session could not be saved locally. Keep this tab open to retain progress.')}
 },[hand,history,checkpoints,archive,activeSeed,handNumber,added,style,overrides,manual,continuous,rebuy,autoDeal])
 function continueBots(next:ManualHand,prior:BotMove[]){setRevealing(!!next.result);setHand(next);setAmount(actorLegal(next.betting)?.min??0);setHistory(prior)}
 useEffect(()=>{
  if(!active||!visible||manual||paused||!hand||hand.result||hand.betting.actorId===null||hand.betting.actorId===hand.scenario.heroId)return
  const timer=window.setTimeout(()=>{
   try{
    const result=runBots(hand,style,random.current,pace===0?100:1,overrides)
    setRevealing(!!result.hand.result);setHand(result.hand);setHistory(prev=>[...prev,...result.moves]);setAmount(actorLegal(result.hand.betting)?.min??0)
   }catch(e){setError(String(e));setPaused(true)}
  },pace)
  return ()=>window.clearTimeout(timer)
 },[hand,manual,paused,pace,style,overrides,active,visible])

 const start=()=>{try{const n=seed.trim()===''?Math.floor(Math.random()*4294967296):Number(seed);if(!Number.isInteger(n)||n<0||n>4294967295)throw Error('Seed must be an unsigned 32-bit integer');random.current=seededRandom(n);continueBots(beginHand(scenario,random.current),[]);setActiveSeed(n);setHandNumber(1);setReviewOpen(false);setResponseFocus(null);setArchive([]);setEstimates({key:'',rows:[]});setAdded(0);setPaused(false);setCheckpoints([]);setError('')}catch(e){setError(String(e))}}
 const nextDeal=()=>{try{
 if(!hand||revealing||dealt.current===hand)return
 const next=nextSessionConfig(hand,rebuy)
 const n=Math.floor(random.current()*4294967296)
 random.current=seededRandom(n)
 const newHand=beginHand(next.scenario,random.current)
 dealt.current=hand;setReviewOpen(false);continueBots(newHand,[])
 setArchive(prev=>[...prev,{number:handNumber,hand,history,checkpoints}].slice(-50));setActiveSeed(n);setHandNumber(v=>v+1);setResponseFocus(null);setAdded(v=>v+next.added);setCheckpoints([]);setPaused(false);setError('')
 }catch(e){setError(String(e))}}
 const nextError=(()=>{if(!hand?.result)return '';try{nextSessionConfig(hand,rebuy);return ''}catch(e){return e instanceof Error?e.message:String(e)}})()
 const autoReady=autoDealReady({enabled:autoDeal,continuous,active,visible,settled:!!hand?.result,revealing,reviewing:reviewOpen,paused:!manual&&paused,canContinue:!nextError&&!error})
 const autoNext=useEffectEvent(()=>{if(autoReady)nextDeal()})
 useEffect(()=>{
  if(!autoReady)return
  const timer=window.setTimeout(()=>autoNext(),AUTO_DEAL_DELAY_MS)
  return ()=>window.clearTimeout(timer)
 },[autoReady,hand,handNumber])
 const act=(action:Action,n=0)=>{try{if(hand&&hand.betting.actorId!==null){const id=hand.betting.actorId,l=actorLegal(hand.betting);const move={id,action,...(l&&action===l.aggressive&&l.min!==null&&l.max!==null?{sizing:{min:l.min,max:l.max}}:{}),amount:action==='call'?(actorLegal(hand.betting)?.call??0):n,street:hand.betting.street,potBefore:pot(hand.betting),board:hand.scenario.board.filter((c):c is CardCode=>c!==null)};const prediction=id===hand.scenario.heroId?capturePrediction(predictionRows,move,estimates.settings):undefined;const next=actHand(hand,id,action,n,random.current);continueBots(next,[...history,move]);if(id===hand.scenario.heroId&&!manual&&!quiz){const feedback=premiumPick&&!premiumPick.modelClearlyAgrees?null:decisionFeedback(rows,action,move.amount);if(feedback)recordFeedback({...feedback,street:move.street,checkpoint:{hand,history,chosen:move,style,overrides,prediction}})}if(id===hand.scenario.heroId){setCheckpoints(prev=>[...prev,{hand,history,chosen:move,style,overrides,prediction}])}}setError('')}catch(e){setError(String(e))}}
 const completed=hand?.result&&!revealing?[...archive,{number:handNumber,hand,history,checkpoints}]:archive
 const stats=sessionStats(completed)
 const state=hand?.betting
 const responseFocusId=!manual&&!hand?.result&&state?.players.some(p=>p.id===responseFocus&&p.id!==hand?.scenario.heroId&&!p.folded&&p.remaining>0)?responseFocus:null
 const sizingHistory=observedSizing(completed)
 const format=(n:number,precision=2)=>displayChips(n,state?.bigBlind??scenario.blinds?.big??2,unit,precision)
 const actor=state?.actorId
 const legal=state&&!hand?.result&&(manual||actor===hand?.scenario.heroId)?actorLegal(state):null
 const sizing=state&&legal?aggressiveSizePreview(state,amount):null
 const manualPrice=manual&&state&&legal?projectCall(state):null
 const estimateKey=JSON.stringify([handNumber,activeSeed,history.length,state,actor,amount,style,overrides,quiz,manual])
 const receiveEstimates=useCallback((rows:ResponseRow[],settings?:PredictionSettings)=>setEstimates({key:estimateKey,rows,settings}),[estimateKey])
 const predictionRows=!manual&&legal&&estimates.key===estimateKey?estimates.rows:[]
 const rows=quiz?[]:predictionRows
 const premiumPick=hand?strategicPreflopPreference(hand.betting,hand.scenario.seats.find(s=>s.id===hand.scenario.heroId)!.cards.filter(c=>c!==null),rows):null
 const pick=premiumPick?.choice??recommendAction(rows)
 const favored=(action:string,risk:number)=>pick?.action===action&&pick.risk===risk?'action-favored':undefined
 const lastOpponent=history.filter(m=>m.id!==hand?.scenario.heroId).at(-1)
 return <ChipDisplayContext.Provider value={unit}><section className="analysis-section practice-panel" data-amount-unit={unit}><div className="practice-toolbar"><button type="button" onClick={start}>{hand?'New session':'Deal hand'}</button><label>Display amounts <select aria-label="Display amounts" value={unit} onChange={e=>{const value=e.target.value as ChipUnit;setUnit(value);try{localStorage.setItem('plometry.displayUnit',value)}catch{/* preference is optional */}}}><option value="chips">Chips</option><option value="bb">Big blinds</option></select></label><label title="Deal again after the winner has been displayed for two seconds"><input type="checkbox" checked={autoDeal} onChange={e=>{setAutoDeal(e.target.checked);if(e.target.checked){setContinuous(true);setPaused(false)}}}/> Auto-Deal</label><details className="practice-settings"><summary>Settings</summary><div className="control-row"><label><input type="checkbox" checked={manual} onChange={e=>{setManual(e.target.checked);setReviewOpen(false);setRevealing(false);setResponseFocus(null);setArchive([]);setHand(null);setHistory([]);setCheckpoints([])}}/> Manual mode</label><label>Bot style <select disabled={!!hand&&!hand.result} value={style} onChange={e=>setStyle(e.target.value as BotStyle)}>{botStyles.map(s=><option key={s}>{s}</option>)}</select></label><label>Practice seed <input type="number" min={0} max={4294967295} value={seed} placeholder="Random" onChange={e=>setSeed(e.target.value)}/></label><label><input type="checkbox" checked={continuous} onChange={e=>{setContinuous(e.target.checked);if(!e.target.checked)setAutoDeal(false)}}/> Continuous session</label>{continuous&&<label>Opponent rebuy (0 = leave) <input type="number" min={0} max={1000000000} value={rebuy} onChange={e=>setRebuy(Number(e.target.value))}/></label>}<label><input type="checkbox" checked={quiz} onChange={e=>{setEstimates({key:'',rows:[]});setQuiz(e.target.checked)}}/> Think first</label></div>
 {!manual&&<OpponentSetup sizing={sizingHistory} scenario={scenario} style={style} overrides={overrides} onChange={setOverrides} disabled={!!hand&&!hand.result}/>}</details></div>
 {hand&&state&&<><div className="practice-layout"><div className="practice-main"><div className="hand-strip"><strong>Hand {handNumber}</strong><span>{state.street}</span><details><summary>Session info</summary><p>Rebuys: {added} · Seed: {activeSeed} <button type="button" onClick={()=>setSeed(String(activeSeed))}>Reuse seed</button></p></details></div><PracticeTable key={handNumber+':'+activeSeed} hand={hand} hud={hudStats(archive)} style={style} overrides={overrides} history={history} manual={manual} animate={pace!==0} onRevealComplete={()=>setRevealing(false)} focusId={legal&&!manual?lastOpponent?.id:undefined} responseFocusId={responseFocusId} onResponseFocus={setResponseFocus}/>
 {legal&&<div className="control-row practice-actions" role="group" aria-label="Legal poker actions"><button className={favored('fold',0)} type="button" onClick={()=>act('fold')}>Fold</button><button className={favored(legal.check?'check':'call',legal.call)} type="button" onClick={()=>act(legal.check?'check':'call')}>{legal.check?'Check':'Call '+format(legal.call)}</button>{legal.min!==null&&legal.max!==null&&<><label className="bet-slider">Add {format(amount)}{unit==='chips'?' chips':''} {sizing&&<span className="raise-to-preview" data-street-total={sizing.streetTotal}>{sizing.action==='raise'?'Raise to':'Bet'} {format(sizing.streetTotal)}{unit==='chips'?' chips':''}</span>} <input aria-label="Bet or raise size" type="range" min={legal.min} max={legal.max} step={1} value={Math.max(legal.min,Math.min(legal.max,amount))} onChange={e=>setAmount(Number(e.target.value))}/></label><label>Additional chips ({legal.min}–{legal.max}) <input type="number" min={legal.min} max={legal.max} value={amount} onChange={e=>setAmount(Number(e.target.value))}/></label><button className={favored(legal.aggressive,amount)} type="button" disabled={!Number.isSafeInteger(amount)||amount<legal.min||amount>legal.max} onClick={()=>act(legal.aggressive,amount)}>{legal.aggressive==='raise'?'Raise to':'Bet'} {sizing?format(sizing.streetTotal):'—'}</button><div className="pot-sizing-presets" role="group" aria-label="Quick pot sizing">{potSizingPresets(state).map(p=><button key={p.label} type="button" title={format(p.amount)+(p.clamped?' · adjusted to legal limit':'')} aria-pressed={amount===p.amount} onClick={()=>setAmount(p.amount)}>{p.label}</button>)}</div></>}</div>}
 {!manual&&<div className="control-row playback-controls"><label>Speed <select value={pace} onChange={e=>setPace(Number(e.target.value))}><option value={1200}>Slow</option><option value={650}>Normal</option><option value={200}>Fast</option><option value={0}>Instant</option></select></label><button type="button" onClick={()=>setPaused(v=>!v)}>{paused?'Resume':'Pause'}</button>{paused&&!hand.result&&actor!==hand.scenario.heroId&&<button type="button" onClick={()=>{try{const r=runBots(hand,style,random.current,1,overrides);continueBots(r.hand,[...history,...r.moves])}catch(e){setError(String(e))}}}>Next opponent action</button>}</div>}
 <p role="status" className="practice-event">{history.length?(()=>{const m=history[history.length-1];return m.street+' · '+seatName(hand.scenario,m.id)+' '+m.action+(m.amount?' '+format(m.amount):'')+(m.street!==state.street?' → '+state.street:'')})():'Blinds posted · cards dealt'}</p>
 </div><aside className="practice-coaching"><h3>Coach</h3>
 {manualPrice&&!quiz&&<CallPrice projection={manualPrice}/>}
 {legal&&!manual&&actor===hand.scenario.heroId&&(quiz?<DecisionQuiz key={handNumber+':'+history.length} hand={hand} amount={amount} onCommit={prediction=>recordPrediction({...prediction,street:hand.betting.street,seed:activeSeed,decision:history.length})}><DecisionCoach pastHands={archive} onChooseSize={setAmount} responseFocusId={responseFocusId} onResponseFocus={setResponseFocus} onEstimates={receiveEstimates} amount={amount} hand={hand} style={style} history={history} overrides={overrides}/></DecisionQuiz>:<DecisionCoach pastHands={archive} onChooseSize={setAmount} responseFocusId={responseFocusId} onResponseFocus={setResponseFocus} onEstimates={receiveEstimates} amount={amount} hand={hand} style={style} history={history} overrides={overrides}/>)}

 {!legal&&!hand.result&&<p>Waiting for your turn…</p>}</aside></div>
 <details><summary>Action history ({history.length})</summary>{history.map((m,i)=><p key={i}>{m.street} · {seatName(hand.scenario,m.id)} · {m.action} {m.amount?format(m.amount):''}</p>)}</details>
 {revealing&&<p role="status">Completing showdown and pot awards…</p>}{hand.result&&!revealing&&continuous&&<div className="practice-next"><button type="button" disabled={!!nextError} onClick={nextDeal}>Deal next hand</button>{autoReady&&<span role="status" className="auto-deal-status">Auto-dealing in 2 seconds…</span>}{nextError&&<small>{nextError}</small>}{autoDeal&&!autoReady&&!nextError&&<small>Auto-Deal paused</small>}</div>}
 {hand.result&&!revealing&&<HandReview key={handNumber+':'+activeSeed} onOpen={setReviewOpen} history={history} checkpoints={checkpoints} originalStack={hand.result.players.find(p=>p.id===hand.scenario.heroId)!.stack}/>}
 {hand.result&&!revealing&&<details><summary>Settlement</summary>{hand.result.awards.map((p,i)=><p key={i}>{i===0?'Main pot':'Side pot '+i}: {format(p.amount)} → {p.winners.map(id=>seatName(hand.scenario,id)).join(', ')}</p>)}{hand.result.players.map(p=><p key={p.id}>{seatName(hand.scenario,p.id)}: payout {format(p.payout)}, final stack {format(p.stack)}</p>)}</details>}</>}
 {!revealing&&completed.length>0&&<details className="analysis-section"><summary>Session dashboard · {completed.length} retained hands</summary><p>Net chips from retained completed hands, excluding rebuys. Up to 50 earlier hands plus the current hand are retained locally.</p><SessionAnalytics hands={completed}/><PredictionCalibration hands={completed}/><HudStats hands={completed}/>{Object.entries(stats).map(([id,s])=><p key={id}>{Number(id)===hand?.scenario.heroId?'Hero':'Seat '+id}: {s.net>0?'+':''}{s.net} chips · {s.hands} hands</p>)}{archive.map(a=><details key={a.number}><summary>Hand {a.number} · hero stack {a.hand.result?.players.find(p=>p.id===a.hand.scenario.heroId)?.stack}</summary><PracticeTable hand={a.hand} history={a.history} manual={false}/><HandReview history={a.history} checkpoints={a.checkpoints} originalStack={a.hand.result!.players.find(p=>p.id===a.hand.scenario.heroId)!.stack}/></details>)}</details>}<LearningJournal/>{storageError&&<p role="alert">{storageError}</p>}{error&&<p role="alert">{error}</p>}</section></ChipDisplayContext.Provider>
}
