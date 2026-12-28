import {sessionAnalytics} from '../engine/sessionAnalytics'
import type {ArchivedHand} from '../engine/sessionArchive'
export function SessionAnalytics({hands}:{hands:ArchivedHand[]}){
 const a=sessionAnalytics(hands)
 if(!a.hands)return null
 const low=Math.min(0,...a.points.map(p=>p.net)),high=Math.max(0,...a.points.map(p=>p.net)),y=(n:number)=>100-90*(n-low)/(high-low||1)
 const path=['0,'+y(0),...a.points.map((p,i)=>((i+1)*300/a.hands)+','+y(p.net))].join(' ')
 return <section className="session-analytics"><h3>Hero performance</h3><p>Net {a.net} chips · VPIP {(100*a.vpip/a.hands).toFixed(1)}% · PFR {(100*a.pfr/a.hands).toFixed(1)}% · Postflop aggression factor {a.calls?(a.aggressive/a.calls).toFixed(2):a.aggressive?'∞':'—'}</p><svg viewBox="-5 0 310 115" role="img" aria-label={'Cumulative net chips, ending at '+a.net}><line x1="0" x2="300" y1={y(0)} y2={y(0)} stroke="currentColor" strokeDasharray="4 4" opacity=".5"/><polyline points={path} fill="none" stroke="#91cf82" strokeWidth="2"/>{a.points.map((p,i)=><circle key={p.number} cx={(i+1)*300/a.hands} cy={y(p.net)} r="2" fill="#91cf82"><title>Hand {p.number}: {p.net} chips</title></circle>)}</svg><p>Retained hands only; forced blinds do not count toward VPIP. Aggression factor = postflop bets and raises divided by calls.</p><table><thead><tr><th>Position</th><th>Hands</th><th>Net chips</th></tr></thead><tbody>{Object.entries(a.positions).map(([pos,r])=><tr key={pos}><td>{pos}</td><td>{r.hands}</td><td>{r.net}</td></tr>)}</tbody></table></section>
}
