import {actorLegal} from './bots.ts'
import {startBetting,playAction,advanceRound,pot,streets,type Action,type Street} from './betting.ts'
import type {CardCode} from './cards.ts'
import {position,type Scenario} from './scenario.ts'
import {riverCallPrice} from './riverPolicy.ts'

export interface ImportedMove {seat:number;street:Street;action:Action;amount:number;potBefore:number;call:number;canRaise:boolean;price:number;opponents:number;min:number|null;max:number|null}
export interface ImportedPlayer {seat:number;alias:string;position:string;stack:number;cards?:CardCode[];payout:number}
export interface ImportedHand {id:string;source:'PokerStars';playedAt?:string;blinds:{small:number;big:number};button:number;hero?:number;players:ImportedPlayer[];board:CardCode[];moves:ImportedMove[];pot:number;rake:number}
export const historyKey='plometry.imported-hands.v1'
const chipPattern='[\\$€£]?[0-9][0-9,]*(?:\\.[0-9]{1,2})?'
function chips(value:string){
 if(!new RegExp('^'+chipPattern+'$').test(value))throw Error('Unsupported amount')
 const [whole,fraction='']=value.replace(/[$€£,]/g,'').split('.')
 const n=Number(whole)*100+Number(fraction.padEnd(2,'0'))
 if(!Number.isSafeInteger(n)||n<0||n>1e12)throw Error('Invalid chip amount')
 return n
}
// Local stable aliases; pseudonymization, not a claim of irreversible anonymity.
function alias(value:string,salt:string){
 let n=2166136261
 for(const c of salt+'\0'+value){n^=c.charCodeAt(0);n=Math.imul(n,16777619)}
 return (n>>>0).toString(36).padStart(7,'0')
}
function scopeFor(salt:string){return alias('identity-scope',salt)}
const scoped=(prefix:'PS'|'P',scope:string,value:string)=>prefix+'-'+scope+'-'+value
/** PokerStars often adds an ET equivalent in brackets. Only recognized,
 * unambiguous timezone timestamps are eligible for chronological evaluation. */
const eastern=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
export function historyTimestamp(header:string){
 const matches=[...header.matchAll(/(\d{4})\/(\d{2})\/(\d{2}) (\d{1,2}):(\d{2}):(\d{2}) (ET|UTC|GMT)\b/g)]
 const m=matches.at(-1);if(!m)return undefined
 const parts=m.slice(1,7).map(Number),[y,M,d,h,min,sec]=parts
 const wall=Date.UTC(y,M-1,d,h,min,sec),date=new Date(wall)
 if([date.getUTCFullYear(),date.getUTCMonth()+1,date.getUTCDate(),date.getUTCHours(),date.getUTCMinutes(),date.getUTCSeconds()].some((v,i)=>v!==parts[i]))return undefined
 if(m[7]!=='ET')return date.toISOString()
 const candidates=[4,5].map(offset=>new Date(wall+offset*3600000)).filter(t=>{
  const p=Object.fromEntries(eastern.formatToParts(t).map(x=>[x.type,x.value]))
  return [p.year,p.month,p.day,p.hour,p.minute,p.second].map(Number).every((v,i)=>v===parts[i])
 })
 return candidates.length===1?candidates[0].toISOString():undefined
}
function cards(value:string):CardCode[]{
 const list=value.trim().split(/\s+/)
 if(list.some(c=>! /^[AKQJT98765432][shdc]$/.test(c))||new Set(list).size!==list.length)throw Error('Invalid cards')
 return list as CardCode[]
}
function bracketed(line:string){return [...line.matchAll(/\[([^\]]+)\]/g)].flatMap(m=>cards(m[1]))}
const movePattern=new RegExp('^(folds|checks|calls ('+chipPattern+')|bets ('+chipPattern+')|raises ('+chipPattern+') to ('+chipPattern+'))(?: and is all-in)?$')
const seatPattern=new RegExp('^Seat (\\d+): (.+) \\(('+chipPattern+') in chips\\)$')
const blindPattern=new RegExp('^posts (small|big) blind ('+chipPattern+')(?: and is all-in)?$')
const totalPattern=new RegExp('^Total pot ('+chipPattern+')(?: .*?)? \\| Rake ('+chipPattern+')')
const collectPattern=new RegExp('^(.+) collected ('+chipPattern+') from (?:main pot|side pot(?:-\\d+)?|pot)$')
const refundPattern=new RegExp('^Uncalled bet \\(('+chipPattern+')\\) returned to (.+)$')
export function parsePokerStarsHand(raw:string,salt:string):ImportedHand{
 const lines=raw.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
 const header=lines[0]?.match(new RegExp('^PokerStars (?:Hand|Game) #(\\d+): Omaha Pot Limit \\(('+chipPattern+')/('+chipPattern+')(?: [A-Z]{3})?\\)'))
 if(!header)throw Error('Only English four-card Omaha Pot Limit cash histories are supported')
 const table=lines.find(s=>s.startsWith('Table ')),button=Number(table?.match(/Seat #(\d+) is the button/)?.[1])
 const blinds={small:chips(header[2]),big:chips(header[3])}
 if(!Number.isInteger(button)||blinds.small<=0||blinds.big<blinds.small)throw Error('Missing button or invalid blinds')
 const names=new Map<string,number>(),players:ImportedPlayer[]=[]
 for(const line of lines.slice(1,lines.indexOf('*** HOLE CARDS ***'))){
  const match=line.match(seatPattern)
  if(match){
   const seat=Number(match[1]),stack=chips(match[3])
   if(!stack||names.has(match[2])||players.some(p=>p.seat===seat))throw Error('Invalid or duplicate seat')
   names.set(match[2],seat);players.push({seat,alias:scoped('P',scopeFor(salt),alias(match[2],salt)),position:'',stack,payout:0})
  }else if(/^Seat \d+:/.test(line))throw Error('Unsupported seat status')
 }
 players.sort((a,b)=>a.seat-b.seat)
 if(players.length<2||players.length>10||!players.some(p=>p.seat===button))throw Error('Invalid table roster')
 const scenario:Scenario={heroId:button,dealerId:button,blinds,board:Array(5).fill(null),seats:players.map(p=>({id:p.seat,stack:p.stack,cards:Array(4).fill(null)}))}
 for(const p of players)p.position=position(scenario,p.seat)
 let state=startBetting(scenario),inPlay=false,summary=false,showdown=false,hero:number|undefined,board:CardCode[]=[],reportedPot:number|undefined,rake:number|undefined
 const moves:ImportedMove[]=[],posted=new Set<number>(),refunds=new Map<number,number>()
 const player=(name:string)=>{const seat=names.get(name),p=players.find(p=>p.seat===seat);if(!p)throw Error('Unknown player');return p}
 for(const line of lines.slice(1)){
  if(line==='*** HOLE CARDS ***'){inPlay=true;continue}
  if(line==='*** SHOW DOWN ***'){showdown=true;continue}
  if(line==='*** SUMMARY ***'){summary=true;continue}
  if(summary){const t=line.match(totalPattern);if(t){reportedPot=chips(t[1]);rake=chips(t[2])}continue}
  if(/^\*\*\* (FLOP|TURN|RIVER) \*\*\*/.test(line)){
   if(!inPlay||state.actorId!==null||state.players.filter(p=>!p.folded).length<2)throw Error('Incomplete prior betting round')
   const next=bracketed(line),expected=board.length===0?3:board.length+1
   if(!line.startsWith('*** '+(expected===3?'FLOP':expected===4?'TURN':'RIVER')+' ***')||next.length!==expected||next.length>5||board.some((c,i)=>next[i]!==c))throw Error('Invalid board sequence')
   state=advanceRound(state);board=next;continue
  }
  const dealt=line.match(/^Dealt to (.+) \[([^\]]+)\]$/)
  if(dealt){const p=player(dealt[1]),hole=cards(dealt[2]);if(hole.length!==4||hero!==undefined)throw Error('Expected exactly four hero cards');p.cards=hole;hero=p.seat;continue}
  const collect=line.match(collectPattern)
  if(collect){player(collect[1]).payout+=chips(collect[2]);continue}
  const refund=line.match(refundPattern)
  if(refund){const p=player(refund[2]),n=chips(refund[1]);if(refunds.get(p.seat)!==n)throw Error('Unmatched uncalled wager');refunds.delete(p.seat);continue}
  const colon=line.lastIndexOf(': '),name=colon>=0?line.slice(0,colon):'',body=colon>=0?line.slice(colon+2):''
  if(!names.has(name))continue
  const p=player(name),blind=body.match(blindPattern)
  if(blind){
   const expected=state.players.find(q=>q.id===p.seat)!.street
   if(inPlay||posted.has(p.seat)||chips(blind[2])!==expected||expected===0||blind[1]!== (p.position==='BB'?'big':'small'))throw Error('Unsupported or inconsistent blind')
   posted.add(p.seat);continue
  }
  if(body.startsWith('shows ')){
   if(!showdown||state.actorId!==null)throw Error('Cards exposed before showdown')
   const hole=bracketed(body)
   if(hole.length!==4||p.cards&&p.cards.some(c=>!hole.includes(c)))throw Error('Invalid shown cards')
   p.cards=hole;continue
  }
  if(/^(mucks hand|doesn't show hand|said,)/.test(body))continue
  const action=body.match(movePattern)
  if(!action)throw Error('Unsupported player action')
  if(!inPlay||showdown||state.actorId!==p.seat)throw Error('Unexpected action order')
  const legal=actorLegal(state)!
  const kind:Action=body.startsWith('folds')?'fold':body.startsWith('checks')?'check':body.startsWith('calls')?'call':body.startsWith('bets')?'bet':'raise'
  const contribution=state.players.find(q=>q.id===p.seat)!
  const amount=kind==='call'?chips(action[2]):kind==='bet'?chips(action[3]):kind==='raise'?chips(action[5])-contribution.street:0
  if(kind==='call'&&amount!==legal.call||kind==='raise'&&chips(action[4])!==chips(action[5])-state.currentBet)throw Error('Incorrect call or raise size')
  moves.push({seat:p.seat,street:state.street,action:kind,amount,potBefore:pot(state),call:legal.call,canRaise:legal.max!==null,price:riverCallPrice(state,legal.call),opponents:state.players.filter(q=>!q.folded&&q.id!==p.seat).length,min:legal.min,max:legal.max})
  const before=state;state=playAction(state,p.seat,kind,amount)
  for(const q of before.players){
   const returned=q.total+(q.id===p.seat?amount:0)-state.players.find(v=>v.id===q.id)!.total
   if(returned>0)refunds.set(q.id,returned)
  }
 }
 if(!inPlay||!summary||state.actorId!==null||state.players.filter(q=>!q.folded).length>1&&state.street!=='River'||reportedPot===undefined||rake===undefined||reportedPot!==pot(state)||players.reduce((n,p)=>n+p.payout,0)!==reportedPot-rake)throw Error('Incomplete hand or inconsistent pot/payout summary')
 if(posted.size!==2||refunds.size)throw Error('Missing blind or uncalled wager record')
 if(rake>reportedPot||players.some(p=>p.payout>0&&state.players.find(q=>q.id===p.seat)?.folded))throw Error('Invalid payout recipient or rake')
 const known=[...players.flatMap(p=>p.cards??[]),...board]
 if(new Set(known).size!==known.length)throw Error('Duplicate known card')
 return {id:scoped('PS',scopeFor(salt),alias(header[1],salt)),source:'PokerStars',playedAt:historyTimestamp(lines[0]),blinds,button,hero,players,board,moves,pot:reportedPot,rake}
}
/** Recompute every public move from the ledger, never trusting imported
 * action-time features. The callback receives only the state before acting. */
export function replayImported(h:ImportedHand,visit?:(state:ReturnType<typeof startBetting>,m:ImportedMove,index:number,board:CardCode[])=>void){
 const scenario:Scenario={heroId:h.hero??h.button,dealerId:h.button,blinds:h.blinds,board:Array(5).fill(null),seats:h.players.map(p=>({id:p.seat,stack:p.stack,cards:Array(4).fill(null)}))}
 let state=startBetting(scenario)
 const visible=(street:Street)=>h.board.slice(0,street==='Preflop'?0:streets.indexOf(street)+2)
 for(const [i,m] of h.moves.entries()){
  while(state.street!==m.street){
   if(streets.indexOf(state.street)>=streets.indexOf(m.street)||visible(streets[streets.indexOf(state.street)+1]).length!==streets.indexOf(state.street)+3)throw Error('Invalid street/board sequence')
   state=advanceRound(state)
  }
  const legal=actorLegal(state)
  if(!legal||state.actorId!==m.seat)throw Error('Invalid normalized action order')
  if(m.action==='call'?m.amount!==legal.call:m.action==='check'||m.action==='fold'?m.amount!==0:false)throw Error('Invalid normalized contribution')
  const expected:ImportedMove={seat:m.seat,street:state.street,action:m.action,amount:m.amount,potBefore:pot(state),call:legal.call,canRaise:legal.max!==null,price:riverCallPrice(state,legal.call),opponents:state.players.filter(q=>!q.folded&&q.id!==m.seat).length,min:legal.min,max:legal.max}
  for(const k of Object.keys(expected) as (keyof ImportedMove)[])if(expected[k]!==m[k])throw Error('Inconsistent action-time '+k)
  visit?.(state,expected,i,visible(state.street));state=playAction(state,m.seat,m.action,m.amount)
 }
 const target=h.board.length===0?'Preflop':h.board.length===3?'Flop':h.board.length===4?'Turn':'River'
 while(state.street!==target){
  if(streets.indexOf(state.street)>=streets.indexOf(target))throw Error('Invalid final board')
  state=advanceRound(state)
 }
 if(state.actorId!==null||state.players.filter(q=>!q.folded).length>1&&state.street!=='River'||pot(state)!==h.pot||h.rake>h.pot||h.players.reduce((n,p)=>n+p.payout,0)!==h.pot-h.rake||h.players.some(p=>p.payout>0&&state.players.find(q=>q.id===p.seat)?.folded))throw Error('Inconsistent completed ledger')
 return state
}

const validAmount=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=1e12
const safeCards=(v:unknown):v is CardCode[]=>Array.isArray(v)&&v.every(c=>typeof c==='string'&&/^[AKQJT98765432][shdc]$/.test(c))
export function normalizeImportedHand(value:unknown):ImportedHand{
 const h=value as ImportedHand
 if(!h||h.source!=='PokerStars'||typeof h.id!=='string'||!/^PS-[a-z0-9]{7}-[a-z0-9]{7}$/.test(h.id)||!validAmount(h.blinds?.small)||!validAmount(h.blinds?.big)||h.blinds.small===0||h.blinds.big<h.blinds.small||!validAmount(h.pot)||!validAmount(h.rake)||!Array.isArray(h.players)||h.players.length<2||h.players.length>10||!safeCards(h.board)||![0,3,4,5].includes(h.board.length)||!Array.isArray(h.moves)||h.moves.length>1000)throw Error('Invalid normalized hand')
 if(h.playedAt!==undefined&&(typeof h.playedAt!=='string'||!Number.isFinite(Date.parse(h.playedAt))||new Date(h.playedAt).toISOString()!==h.playedAt))throw Error('Invalid normalized timestamp')
 const scope=h.id.split('-')[1],players=h.players.map(p=>{
  if(!p||!Number.isInteger(p.seat)||p.seat<1||p.seat>10||typeof p.alias!=='string'||!new RegExp('^P-'+scope+'-[a-z0-9]{7}$').test(p.alias)||!validAmount(p.stack)||p.stack===0||!validAmount(p.payout)||p.cards!==undefined&&(!safeCards(p.cards)||p.cards.length!==4))throw Error('Invalid normalized player')
  return {seat:p.seat,alias:p.alias,position:p.position,stack:p.stack,...(p.cards?{cards:[...p.cards]}:{}),payout:p.payout}
 })
 if(new Set(players.map(p=>p.seat)).size!==players.length||new Set(players.map(p=>p.alias)).size!==players.length||players.some((p,i)=>i>0&&p.seat<=players[i-1].seat)||!players.some(p=>p.seat===h.button)||h.hero!==undefined&&!players.some(p=>p.seat===h.hero&&p.cards?.length===4))throw Error('Invalid normalized roster')
 const scenario:Scenario={heroId:h.hero??h.button,dealerId:h.button,blinds:h.blinds,board:Array(5).fill(null),seats:players.map(p=>({id:p.seat,stack:p.stack,cards:Array(4).fill(null)}))}
 if(players.some(p=>p.position!==position(scenario,p.seat)))throw Error('Invalid normalized position')
 const known=[...h.board,...players.flatMap(p=>p.cards??[])]
 if(new Set(known).size!==known.length)throw Error('Duplicate known card')
 const moves=h.moves.map(m=>{
  if(!m||!streets.includes(m.street)||!['fold','check','call','bet','raise'].includes(m.action)||!validAmount(m.amount))throw Error('Invalid normalized move')
  return {seat:m.seat,street:m.street,action:m.action,amount:m.amount,potBefore:m.potBefore,call:m.call,canRaise:m.canRaise,price:m.price,opponents:m.opponents,min:m.min,max:m.max}
 })
 const next:ImportedHand={id:h.id,source:'PokerStars',...(h.playedAt?{playedAt:h.playedAt}:{}),blinds:{small:h.blinds.small,big:h.blinds.big},button:h.button,...(h.hero!==undefined?{hero:h.hero}:{}),players,board:[...h.board],moves,pot:h.pot,rake:h.rake}
 replayImported(next)
 return next
}
function migrateLegacy(h:ImportedHand,scope:string):ImportedHand{
 if(/^PS-[a-z0-9]{7}$/.test(h.id))return {...h,id:scoped('PS',scope,h.id.slice(3)),players:h.players.map(p=>({...p,alias:scoped('P',scope,p.alias.slice(2))}))}
 return h
}
export function exportHistories(hands:ImportedHand[]){return {version:2,format:'plometry-hand-histories',hands:hands.map(normalizeImportedHand)}}
function mergeHands(candidates:unknown[],existing:ImportedHand[]){
 const hands:ImportedHand[]=[],upgraded:ImportedHand[]=[],errors:{index:number;reason:string}[]=[],seen=new Map(existing.map(h=>[h.id,h]))
 let duplicates=0
 for(const [i,raw] of candidates.entries())try{
  const h=normalizeImportedHand(raw),old=seen.get(h.id)
  if(old){
   const previous=normalizeImportedHand(old),a={...previous,playedAt:undefined},b={...h,playedAt:undefined}
   if(JSON.stringify(a)!==JSON.stringify(b)||previous.playedAt&&h.playedAt&&previous.playedAt!==h.playedAt)throw Error('Conflicting record for existing hand ID')
   duplicates++
   if(!previous.playedAt&&h.playedAt){seen.set(h.id,h);const j=hands.findIndex(x=>x.id===h.id);if(j>=0)hands[j]=h;else upgraded.push(h)}
   continue
  }
  if(existing.length+hands.length>=1000)throw Error('Local limit of 1,000 hands reached; export/clear before another import')
  seen.set(h.id,h);hands.push(h)
 }catch(e){errors.push({index:i+1,reason:e instanceof Error?e.message:'Invalid history'})}
 return {hands,upgraded,duplicates,errors}
}
export function parseNormalizedHistories(text:string,existing:ImportedHand[]=[]){
 if(text.length>10_000_000)throw Error('Import up to 10 MB of normalized JSON')
 const value=JSON.parse(text)
 if(!value||value.version!==2||value.format!=='plometry-hand-histories'||!Array.isArray(value.hands)||value.hands.length>1000)throw Error('Choose a version 2 PLOmetry normalized export (up to 1,000 hands)')
 return mergeHands(value.hands,existing)
}
export function parseHandHistories(text:string,salt:string,existing:ImportedHand[]=[]){
 const candidates:unknown[]=[],indices:number[]=[],errors:{index:number;reason:string}[]=[]
 if(text.length>2_000_000)throw Error('Import up to 2 MB at a time')
 const chunks=text.trim().split(/(?=^PokerStars (?:Hand|Game) #)/m).filter(s=>s.trim())
 for(const [i,chunk] of chunks.entries())try{candidates.push(parsePokerStarsHand(chunk,salt));indices.push(i+1)}catch(e){errors.push({index:i+1,reason:e instanceof Error?e.message:'Invalid history'})}
 const r=mergeHands(candidates,existing)
 return {...r,errors:[...errors,...r.errors.map(e=>({...e,index:indices[e.index-1]}))].sort((a,b)=>a.index-b.index)}
}
export function loadHistory(raw:string|null):{salt:string;hands:ImportedHand[]}{
 try{
  const data=JSON.parse(raw??'null')
  if([1,2].includes(data?.version)&&typeof data.salt==='string'&&Array.isArray(data.hands)&&data.hands.length<=1000){
   const hands=data.hands.map((h:ImportedHand)=>normalizeImportedHand(data.version===1?migrateLegacy(h,scopeFor(data.salt)):h))
   if(new Set(hands.map((h:ImportedHand)=>h.id)).size===hands.length)return {salt:data.salt,hands}
  }
 }catch{/* optional local storage */}
 return {salt:'',hands:[]}
}

/** Replay the exact public prefix at a decision by the dealt-to player.
 * The submitted action, later board, payouts and every other holding are absent. */
export function importedCheckpoint(h:ImportedHand,index:number){
 const hero=h.players.find(p=>p.seat===h.hero)
 if(!hero?.cards||h.moves[index]?.seat!==hero.seat)throw Error('Choose a decision with known own cards')
 let scenario:Scenario={heroId:hero.seat,dealerId:h.button,blinds:{...h.blinds},board:Array(5).fill(null),seats:h.players.map(p=>({id:p.seat,stack:p.stack,cards:p.seat===hero.seat?[...hero.cards!]:Array(4).fill(null)}))}
 let state=startBetting(scenario)
 const history:import('./bots.ts').BotMove[]=[]
 const reveal=(street:Street)=>{
  while(state.street!==street){
   state=advanceRound(state)
   const n=state.street==='Flop'?3:state.street==='Turn'?4:5
   scenario={...scenario,board:Array.from({length:5},(_,i)=>i<n?h.board[i]:null)}
  }
 }
 for(const m of h.moves.slice(0,index)){
  reveal(m.street)
  history.push({id:m.seat,street:m.street,action:m.action,amount:m.amount,potBefore:m.potBefore,board:scenario.board.filter(c=>c!==null)})
  state=playAction(state,m.seat,m.action,m.amount)
 }
 reveal(h.moves[index].street)
 if(state.actorId!==hero.seat)throw Error('Invalid imported decision prefix')
 return {hand:{scenario,betting:state},history}
}
