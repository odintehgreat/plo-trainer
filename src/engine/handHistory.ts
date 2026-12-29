import {actorLegal} from './bots.ts'
import {startBetting,playAction,advanceRound,pot,type Action,type Street} from './betting.ts'
import type {CardCode} from './cards.ts'
import {position,type Scenario} from './scenario.ts'
import {riverCallPrice} from './riverPolicy.ts'

export interface ImportedMove {seat:number;street:Street;action:Action;amount:number;potBefore:number;call:number;canRaise:boolean;price:number;opponents:number;min:number|null;max:number|null}
export interface ImportedPlayer {seat:number;alias:string;position:string;stack:number;cards?:CardCode[];payout:number}
export interface ImportedHand {id:string;source:'PokerStars';blinds:{small:number;big:number};button:number;hero?:number;players:ImportedPlayer[];board:CardCode[];moves:ImportedMove[];pot:number;rake:number}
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
   names.set(match[2],seat);players.push({seat,alias:'P-'+alias(match[2],salt),position:'',stack,payout:0})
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
 return {id:'PS-'+alias(header[1],salt),source:'PokerStars',blinds,button,hero,players,board,moves,pot:reportedPot,rake}
}
export function parseHandHistories(text:string,salt:string,existing:ImportedHand[]=[]){
 const hands:ImportedHand[]=[],errors:{index:number;reason:string}[]=[],seen=new Set(existing.map(h=>h.id))
 let duplicates=0
 if(text.length>2_000_000)throw Error('Import up to 2 MB at a time')
 const chunks=text.trim().split(/(?=^PokerStars (?:Hand|Game) #)/m).filter(s=>s.trim())
 for(const [i,chunk] of chunks.entries())try{
  const h=parsePokerStarsHand(chunk,salt)
  if(seen.has(h.id)){duplicates++;continue}
  if(existing.length+hands.length>=1000)throw Error('Local limit of 1,000 hands reached; export/clear before another import')
  seen.add(h.id);hands.push(h)
 }catch(e){errors.push({index:i+1,reason:e instanceof Error?e.message:'Invalid history'})}
 return {hands,duplicates,errors}
}
export function loadHistory(raw:string|null):{salt:string;hands:ImportedHand[]}{
 try{
  const data=JSON.parse(raw??'null')
  if(data?.version===1&&typeof data.salt==='string'&&Array.isArray(data.hands)&&data.hands.length<=1000&&data.hands.every((h:ImportedHand)=>h?.source==='PokerStars'&&typeof h.id==='string'&&h.blinds?.big>0&&Array.isArray(h.players)&&h.players.length>=2&&h.players.every(p=>typeof p.alias==='string')&&Array.isArray(h.moves)&&Array.isArray(h.board)))return {salt:data.salt,hands:data.hands}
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
