import {EmpiricalFitPanel} from './EmpiricalFitPanel'
import {OpponentLeaguePanel} from './OpponentLeaguePanel'
import {ForumCaseLab} from './ForumCaseLab'
import {ImportedDecisionReview} from './ImportedDecisionReview'
import {useMemo,useState} from 'react'
import {historyKey,loadHistory,parseHandHistories,parseNormalizedHistories,exportHistories,type ImportedHand} from '../engine/handHistory'
import {importedProfiles} from '../engine/importedProfiles'
import type {Count} from '../engine/hudStats'
const rate=(c?:Count)=>c?.opportunities?Math.round(100*c.hits/c.opportunities)+'% ('+c.hits+'/'+c.opportunities+')':'—'
const metrics=['VPIP','PFR','RFI','3-bet','Flop c-bet','Flop fold to c-bet']
export function HandHistoryLab(){
 const [data,setData]=useState(()=>{try{return loadHistory(localStorage.getItem(historyKey))}catch{return {salt:'',hands:[] as ImportedHand[]}}})
 const [text,setText]=useState(''),[notice,setNotice]=useState(''),[error,setError]=useState(''),[selected,setSelected]=useState(''),[clear,setClear]=useState(false)
 const profiles=useMemo(()=>importedProfiles(data.hands),[data.hands])
 const focused=profiles.find(r=>r.alias+':'+r.tableSize===selected)??profiles[0]
 function persist(next:typeof data){
  localStorage.setItem(historyKey,JSON.stringify({version:2,...next}));setData(next)
 }
 function importText(raw:string,normalized=false){
  setError('');setNotice('')
  try{
   const salt=data.salt||crypto.randomUUID()
   const result=normalized?parseNormalizedHistories(raw,data.hands):parseHandHistories(raw,salt,data.hands)
   if(result.hands.length||result.upgraded.length){const replacements=new Map(result.upgraded.map(h=>[h.id,h]));persist({salt,hands:[...data.hands.map(h=>replacements.get(h.id)??h),...result.hands]})}
   setNotice(result.hands.length+' imported · '+result.duplicates+' duplicates · '+result.errors.length+' rejected'+(result.upgraded.length?' · '+result.upgraded.length+' timestamps recovered':''))
   if(result.errors.length)setError(result.errors.slice(0,10).map(e=>'Hand '+e.index+': '+e.reason).join('\n')+(result.errors.length>10?'\nAdditional errors omitted.':''))
   if(result.hands.length)setText('')
  }catch(e){setError(e instanceof Error?e.message:String(e))}
 }
 function download(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(exportHistories(data.hands),null,2)],{type:'application/json'}))
  const a=document.createElement('a');a.href=url;a.download='plometry-pseudonymized-hand-histories.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 return <section className="analysis-section history-lab"><h1>Hand histories</h1><p>Study your own or permitted four-card Omaha cash-game histories. Imported actions stay in this browser; original player names and raw text are not saved.</p>
 <div className="control-row"><label>Import text files <input type="file" accept=".txt,text/plain" multiple onChange={async e=>{const files=Array.from(e.target.files??[]);e.target.value='';try{if(files.reduce((n,f)=>n+f.size,0)>2_000_000)throw Error('Import up to 2 MB at a time');importText((await Promise.all(files.map(f=>f.text()))).join('\n\n'))}catch(e){setError(String(e))}}}/></label><label>Restore normalized JSON <input aria-label="Restore normalized JSON" type="file" accept=".json,application/json" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;try{if(f.size>10_000_000)throw Error('Import up to 10 MB of JSON');importText(await f.text(),true)}catch(err){setError(String(err))}}}/></label></div>
 <label>Or paste PokerStars hand histories<textarea aria-label="Paste hand histories" rows={6} value={text} onChange={e=>setText(e.target.value)} placeholder="PokerStars Hand #…: Omaha Pot Limit …"/></label>
 <div className="control-row"><button type="button" disabled={!text.trim()} onClick={()=>importText(text)}>Import histories</button><button type="button" disabled={!data.hands.length} onClick={download}>Export pseudonymized JSON</button><button type="button" disabled={!data.hands.length} onClick={()=>setClear(v=>!v)}>{clear?'Cancel clear':'Clear imported data'}</button>{clear&&<button type="button" onClick={()=>{try{persist({salt:'',hands:[]});setClear(false);setNotice('Imported histories cleared.')}catch(e){setError(String(e))}}}>Confirm clear</button>}</div>
 {notice&&<p role="status">{notice}</p>}{error&&<p role="alert" style={{whiteSpace:'pre-line'}}>{error}</p>}
 <small>Supported: complete English PokerStars text cash histories, standard blinds, no antes/straddles; unsupported or inconsistent hands are rejected rather than guessed. Up to 1,000 local hands. Version 2 normalized backups preserve pseudonyms and dates; separately salted raw imports cannot be linked across browsers. Forum examples are selective, not a reliable sample of a player's full range.</small>
 <ForumCaseLab/><OpponentLeaguePanel/><EmpiricalFitPanel key={JSON.stringify(data.hands.map(h=>[h.id,h.playedAt]))} hands={data.hands}/><ImportedDecisionReview hands={data.hands}/><h2>Observed player tendencies</h2><p>{data.hands.length} validated hands · {profiles.length} player/table-size groups. Sample counts matter; results are not solver advice.</p>
 {focused&&<><label>Player and table size <select aria-label="Imported player" value={focused.alias+':'+focused.tableSize} onChange={e=>setSelected(e.target.value)}>{profiles.map(r=><option key={r.alias+':'+r.tableSize} value={r.alias+':'+r.tableSize}>{r.alias} · {r.tableSize} seats · {r.counts.VPIP.opportunities} hands</option>)}</select></label>
 <p><strong>{focused.archetype?'Tentative '+focused.archetype:'Unclassified'}</strong> · Labels require at least 80 hands at 5–6 seats and separated VPIP/PFR thresholds. Heads-up profiles remain descriptive.</p>
 <div className="calibration-scroll"><table><thead><tr>{metrics.map(k=><th key={k}>{k}</th>)}</tr></thead><tbody><tr>{metrics.map(k=><td key={k}>{rate(focused.counts[k])}</td>)}</tr></tbody></table></div>
 {focused.archetype&&<p>Use this sample from Practice → Settings → Individual opponents for a matching table size; then fit and check the simulated holdout. Sparse secondary targets retain editable defaults.</p>}
 <details><summary>By position</summary><div className="calibration-scroll"><table><thead><tr><th>Position</th>{metrics.slice(0,4).map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{Object.entries(focused.position).map(([pos,row])=><tr key={pos}><td>{pos}</td>{metrics.slice(0,4).map(k=><td key={k}>{rate(row[k])}</td>)}</tr>)}</tbody></table></div></details>
 <details><summary>By street, number of opponents and price</summary><div className="calibration-scroll"><table><thead><tr><th>Situation</th>{['fold','call','check','raise'].map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{Object.entries(focused.situations).map(([key,row])=><tr key={key}><td>{key}</td>{['fold','call','check','raise'].map(k=><td key={k}>{rate(row[k])}</td>)}</tr>)}</tbody></table></div></details>
 <details><summary>Imported hand lines (most recent 30)</summary>{data.hands.slice(-30).reverse().map(h=><details key={h.id}><summary>{h.id} · {h.playedAt??'Undated'} · {h.players.length} seats · {h.board.join(' ')||'Preflop finish'}</summary><p>Pot {(h.pot/h.blinds.big).toFixed(2)} BB · rake {(h.rake/h.blinds.big).toFixed(2)} BB</p>{h.moves.map((m,i)=><p key={i}>{m.street} · {h.players.find(p=>p.seat===m.seat)?.position} · {m.action} {m.amount?(m.amount/h.blinds.big).toFixed(2)+' BB':''}</p>)}<p>Known cards (end-of-hand record, not inferred): {h.players.filter(p=>p.cards).map(p=>p.alias+' '+p.cards!.join(' ')).join(' · ')||'None shown'}</p></details>)}</details></>}
 <details><summary>Research foundation</summary><p><a href="https://forumserver.twoplustwo.com/38/omaha/what-kind-hands-worth-3-betting-before-flop-254061/" target="_blank" rel="noreferrer">Two Plus Two: selecting three-bets</a> · <a href="https://forumserver.twoplustwo.com/38/omaha/plo100-villain-raises-river-wtf-938488/" target="_blank" rel="noreferrer">Two Plus Two: facing a regular's river raise</a> · <a href="https://www.reddit.com/r/poker/comments/1czl73e" target="_blank" rel="noreferrer">Reddit: multiway loose-passive games</a>.</p><p>These discussions inform qualitative hypotheses, not measured player frequencies. Imported histories are the quantitative data path.</p></details>
 </section>
}
