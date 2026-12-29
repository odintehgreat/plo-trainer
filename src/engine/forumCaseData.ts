import type {CardCode} from './cards.ts'
import type {Street} from './betting.ts'
import type {BotStyle} from './bots.ts'

/** Public factual hand prefixes only. Original teaching prompts are not
 * quotations or claims of consensus. Amounts in integer cents; R = raise TO,
 * C/B = chips added. Seats clockwise from button (seat 1). A ? marks an
 * unresolved decision where the indexed source doesn't give the choice. */
export interface ForumHand {
 id:string;title:string;topic:string;source:string;date:string;hero:number;stacks:number[];blinds:[number,number];hole:CardCode[];
 rounds:{street:Street;newCards:CardCode[];moves:string}[];
 read:string;style:BotStyle;hypotheses:[string,string];outcome?:string;featuredPot?:number
}
const topic=(id:string,title:string,tag:string,slug:string,date:string,hero:number,stacks:number[],blinds:[number,number],hole:string,lines:string[],read:string,style:BotStyle,hypotheses:[string,string],featuredPot?:number,outcome?:string):ForumHand=>({
 id,title,topic:tag,source:slug.startsWith('https:')?slug:'https://forumserver.twoplustwo.com/38/omaha/'+slug+'/',date,hero,stacks,blinds,hole:hole.split(' ') as CardCode[],
 rounds:lines.map((line,i)=>{const [cards,moves]=line.split('|');return {street:(['Preflop','Flop','Turn','River'] as const)[i],newCards:cards?cards.split(' ') as CardCode[]:[],moves}}),
 read,style,hypotheses,featuredPot,outcome
})
export const forumHands:ForumHand[]=[
 topic('river-raise','PLO100: two pair facing a river pot-raise','Bluff-catching','plo100-villain-raises-river-wtf-938488','2010-12',2,[10500,10000,10000],[50,100],'2h Tc Kh Ac',[
  '|1R350 2C300 3F','As Th 6c|2X 1B600 2C600','3c|2X 1X','9h|2B1500 1R6500 2?'],
  'Poster describes a regular; no specific statistics or result in the accessible excerpt.','Balanced',['A regular may raise a polarized range; two pair can be a bluff-catcher.','A value-heavy opponent rarely raises worse here, so folding could save a large call.'],10000),
 topic('three-way-draw','PLO100: middle pair plus draws in a 3-bet pot','Multiway draws','plo100-3-bet-pot-3-way-flop-spot-611941','2009-10',1,[22300,9785,12000,4160,10800],[50,100],'9d Jd 7s Td',[
  '|4F 5R300 1R1050 2C1000 3F 5C750','3d 9s Qd|2X 5X 1?'],
  'Reported CO 26/11 over 107 hands; SB 77/32 with unspecified sample.','Loose-passive',['Bet a combined draw for value and fold equity against weaker continuing hands.','Check behind when two ranges can check-raise and your diamond draw is not the nuts.'],3250),
 topic('aa-fourbet-river','PLO100: aces on a paired, flushing river','Nut blockers','plo100-how-do-i-play-river-536979','2009-07',4,[27125,7105,11450,20375,12450],[50,100],'Qh 2c As Ah',[
  '|4R300 5R1050 1F 2F 3F 4R3300 5C2250','8s 2d 8h|4X 5X','3s|4B3500 5C3500','5s|4?'],
  'Poster describes a solid regular who had reraised twice in the previous twenty hands or so.','Tight-aggressive',['The ace of spades blocks the nut flush and can support selective pressure.','Check when the paired board and strong four-bet calling range make worse calls unlikely.'],13750),
 topic('turned-nuts','PLO100: nut straight with little room behind','Redraws','plo100-rush-turned-nut-straight-turn-river-decision-820548','2010-07',2,[16270,10000,9415,18780,52855,4150],[50,100],'Td Ad Jd Qd',[
  '|4F 5F 6F 1F 2R300 3C200','8s 4c 9c|2B450 3C450','Ts|2B1000 3R3200 2C2200','Qh|2?'],
  'Reported 29/20, 12% three-bet over 312 hands; aggressive flop reactions noted.','Aggressive',['Lead if a worse made hand or chop can respond incorrectly.','Check to retain bluffs when the river changes the nut straight and the stack-to-pot ratio is small.'],7900),
 topic('rundown-fourbet','PLO100: double-suited rundown facing a four-bet','Preflop pressure','plo100-6max-bad-call-pre-502784','2009-06',4,[38770,9195,14240,20000,29090,20415],[50,100],'Js Td Kd Qs',[
  '|4R350 5F 6F 1F 2R1150 3R3500 4C3150'],
  'No individual player tendencies in the available original excerpt.','Balanced',['Continue with a coordinated double-suited hand when equity realization and position justify the price.','Fold if the raising ranges are very narrow and stack depth will force difficult low-SPR decisions.'],5000),
 topic('pair-gutshot','PLO25: marginal pair in a 3-bet pot','Draw discipline','plo25-pair-gutshot-3bet-pot-718721','2010-02',1,[2865,3195,2500,1170,4070],[10,25],'9s 7s 6s 4c',[
  '|4F 5R75 1C75 2R325 3F 5C250 1C250','Qd 7d 3c|2B950 5F 1?'],
  'Reraiser reported 36/9 and 6.5% three-bet; sample not specified. The excerpt specifies $0.25 BB; standard $0.10 SB is assumed.','Tight-aggressive',['Consider whether a pair and gutshot have enough clean outs against a strong three-bet range.','Fold rather than pay nearly pot with a vulnerable pair and limited improvement.'],1950),
 topic('kings-vs-lag','PLO100: kings against an aggressive regular and callers','Preflop pressure','plo-100-very-tricky-preflop-spot-333090','2008-10',5,[10000,17815,3125,9550,27390],[50,100],'Ks Kc As Qh',[
  '|4C100 5R450 1F 2R1550 3C1450 4C1450 5R7750'],
  'Poster reports SB 36/25 over 200 six-max hands and a previous heads-up dynamic; other callers reportedly enter over half their hands.','Loose-aggressive',['Four-bet coordinated kings against a wide squeeze and dead money.','Call or fold rather than create a huge pot if the aggressive player still has many aces and the other ranges are strong.'],5100),
 topic('full-house-value','PLO100: river full house versus a second barrel','Thin value','plo100-fh-3bet-pot-957118','2011-01',1,[14355,20095,4315,10000,5050,20610],[50,100],'6h Kh Kc 7d',[
  '|4F 5F 6R350 1R1200 2F 3F 6C850','Tc 6c 7h|6X 1X','7c|6B1600 1C1600','4d|6B3500 1?'],
  'Fast-fold cash game; poster reports little specific opponent information.','Balanced',['Raise for value if trips and smaller full houses will call often enough.','Call when a raise mainly gets continued against by stronger full houses.'],9250),
 topic('two-pair-nut-draw','PLO100: two pair and nut flush draw against a passive lead','Multiway draws','plo100-2way-hand-3way-pot-727154','2010-03',3,[5640,9204,10150,14211,7707],[50,100],'4c Ah 7d Kh',[
  '|4F 5C100 1F 2C50 3X','7h 8d 4h|2B285 3C285 5R1425 2C1140 3C1140','9d|2B4375 3?'],
  'SB reportedly 46/2 over 170 hands and passive; CO 69/31 over just 32 hands.','Loose-passive',['Continue with redraw potential and consider your price against both ranges.','Fold when a passive player leads near pot on a texture completing straights and another player remains.'],8950),
 topic('double-paired-aces','PLO50: aces after the board pairs twice','Bluff-catching','plo50-aaxx-doublepairturn-804800','2010-06',6,[5275,5622,5718,3256,7126,16500],[25,50],'2d As Ad 2c',[
  '|4C50 5C50 6R275 1F 2F 3F 4C225 5C225','Ks Qh Qs|4X 5X 6B675 4C675 5F','Kc|4X 6X','5c|4B1050 6F'],
  'Villain reportedly had VPIP above 50%; sample size not given.','Loose-passive',['The small river price may justify bluff-catching if the opponent is capable of bluffing missed spades.','Fold if a loose but value-heavy opponent mostly bets kings and queens on the double-paired board.'],3300,'The posted result says Hero folded; the other player received $21.40 after rake. No opposing cards were shown.'),
 topic('deep-kings','PLO100: double-suited kings against a deep four-bet','Preflop pressure','plo100-deep-spew-standard-524454','2009-07',1,[26150,15250,10990,41265,13265],[50,100],'Kd Qs Jd Ks',[
  '|4R350 5C350 1R1550 2F 3F 4R5150 5F 1C3600'],
  'Villain reported 35/27; the poster suspected a wider deep four-bet range. No sample size given.','Loose-aggressive',['Position, double suits and connectivity may make a deep call reasonable if the four-bet range is wide.','A deep four-bet from a tight range creates reverse implied-odds problems even with coordinated kings.'],7200),
 topic('oop-trips','PLO100: trips out of position in a three-bet pot','Pot control','full-oop-3bet-pot-ini-1747197','2019-07',2,[10000,10000,10000,10000,10000,10000],[50,100],'Kd Qh Jd 8h',[
  '|4F 5F 6F 1R350 2R1100 3C1000 1C750','Qs 8d 8c|2X 3X 1B1000 2C1000 3F','Td|2X 1B2000 2?'],
  'Six-handed and 100 BB effective as reported; no opponent statistics supplied.','Balanced',['Continue with trips and back-up improvement against a wider button barrel.','Be cautious about raising: full houses and stronger eights often continue, while bluffs fold.'],7300),
 topic('deep-passive','PLO100: value and draws against a wide passive cold-caller','Multiway value','plo100-deep-3bet-pot-675565','2010-01',1,[19149,10500,17518,10005,7531],[50,100],'6d Jd Th Kh',[
  '|4R350 5F 1R1200 2F 3C1100 4C850','7h 9s Jh|3X 4X 1B2688'],
  'BB reported 67/1 over 63 hands. The available excerpt gives the initial bet and BB raise but not the intervening UTG response; stop at the initial bet.','Loose-passive',['Bet the top pair and combination draw for value and protection against a loose calling range.','Keep the pot smaller at deep stacks when the flush and straight draws can be dominated.'],3650),
 topic('hu-river-pressure','PLO50 HU: river after two barrels','Heads-up pressure','plo50-hu-river-spot-848707','2010-08',2,[8806,16336],[25,50],'Th Tc 2c 5h',[
  '|1R150 2R450 1C300','4h 6h 7s|2B675 1C675','8c|2B1750 1C1750','Jh|2?'],
  'Poster reports a highly aggressive match with the other player folding to three-bets frequently.','Loose-aggressive',['Consider a selective blocker bluff only if the opponent can fold stronger hands to a third barrel.','Check if the river strengthens too much of the two-street calling range.'],5750),
 topic('broadway-vs-wide','PLO50: double-suited broadway versus an extremely wide opener','Heads-up pressure','plo50-akjt-804794','2010-06',2,[12700,5125,1594],[25,50],'Ac Kd Tc Jd',[
  '|1R175 2R575 3F 1C400','Ks 8h Ah|2?'],
  'Poster reports opponent later entered about 95% of 60 hands; this is a small sample.','Loose-passive',['Value bet top two against a wide continuing range and charge heart draws.','Check if the profile raises draws aggressively and deep stacks make a good hand vulnerable.'],1200),
 topic('pair-flushdraw','PLO50: pair and flush draw against a check-raise','Draw discipline','plo50-pair-fd-3bet-pot-929894','2010-12',1,[5000,4700,5000,7580,2100,11300],[25,50],'Jd 8d Td 9s',[
  '|4F 5F 6R110 1R350 2F 3F 6C240','9d 5s Kd|6X 1B525 6R2350 1R4650'],
  'Villain reported 34/29 and frequently folding to c-bets, but sample not specified; poster describes intentional preflop pressure.','Tight-aggressive',['A combination draw may have enough equity to commit against a wide check-raising range.','Fold or call instead if the check-raise range is concentrated on sets and dominating diamonds.'],3650),
 topic('top-two-bvb','PLO50: top two in a blind-versus-blind three-bet pot','Heads-up pressure','plo50-top-two-kj7r-flop-3-bet-pot-573685','2009-08',2,[9285,5000,5250,8485,2570,4590],[25,50],'6h Jc Kh As',[
  '|4F 5F 6F 1F 2R150 3R450 2C300','7h Jd Kc|2?'],
  'Villain reported 30/19, 8% three-bet, 78% c-bet; sample not given.','Tight-aggressive',['Check to let the likely continuation bettor put money in with weaker hands.','Lead for value if too many bad turns or checking through would cost you.'],900),
 topic('rundown-turn','PLO50: connected cards on a changing turn','Redraws','plo50-think-messed-up-hand-pretty-bad-what-line-would-you-take-680479','2010-01',4,[25300,7860,5000,5075,5615],[25,50],'8h 9c 7s 6s',[
  '|4R175 5F 1C175 2C150 3F','9s 5h 7c|2X 4B575 1C575 2F','8s|4?'],
  'No opponent statistics in the accessible prefix.','Balanced',['Value bet a strengthened straight-related holding if weaker hands have enough reason to continue.','Check when the turn enables stronger straights and the opponent can apply pressure in position.'],1725),
 topic('top-two-turn','PLO100: top two facing a turn check-raise','Redraws','top-2-turn-decision-plo100-419022','2009-02',4,[9430,10190,9635,13405,35825,9600],[50,100],'Jc 8c Td Qc',[
  '|4R300 5F 6F 1F 2C250 3F','Qd 6d 8h|2X 4B600 2C600','Jh|2X 4B1500 2R5400 4R12505'],
  'Poster reports an unusual 30/2/5 opponent and observed aggression; sample unknown.','Aggressive',['Continue if aggressive semi-bluffs or weaker value hands form enough of the raising range.','Avoid stacking off against a value-heavy check-raise on a board with many straight and flush possibilities.'],8800),
 topic('two-pair-checkraise','PLO50: top two after a bet and a call','Multiway value','cg-plo50-good-moove-another-way-perhaps-122377','2008-02',3,[4975,5865,16065,2925,2000,3265],[25,50],'Qd Jc 2c Ts',[
  '|4F 5R175 6C175 1F 2C150 3C125','Qh Th 3s|2X 3X 5B350 6F 2C350 3R1700'],
  'No player-specific reads supplied. The indexed history includes a complete showdown.','Balanced',['A top-two check-raise collects value and denies equity to multiple draws.','Be wary of strong multiway aggression: top two is vulnerable to wraps and sets.'],1400,'Poster reports Hero won $44.70 after rake; the other showdown hand was As Jd Js 9h.'),
 topic('set-vs-boats','PLO200: set on a board that pairs on the river','Pot control','https://forumserver.twoplustwo.com/38/omaha/small-stakes-plo-bbv-thread-168709/index385.html','2010',1,[43050,18760,12600,84789,49130,14533],[100,200],'7s Tc Td 9s',[
  '|4R700 5F 6F 1C700 2F 3C500','6s Ts 8d|3X 4X 1B1400 3F 4C1400','Kd|4X 1B3600 4C3600','Kc|4X 1X'],
  'Selected posted hand from a results thread; no reliable opponent statistics.','Balanced',['A river value bet could be called by lower full houses if the range is wide.','Check behind on a paired river if worse hands fold while stronger full houses continue.'],12200,'The reported result was a $119 payout to UTG, showing 6d Js Ks Ad.'),
 topic('hu-full-house','PLO 2/5 HU: full house facing pot on the river','Bluff-catching','https://www.reddit.com/r/Poker_Theory/comments/1so8q57','2026-04',1,[90000,90000],[200,500],'Js Jd Jc Ks',[
  '|1R1000 2C500','Jh 8h 3c|2B2000 1R8000 2C6000','As|2X 1B18000 2C18000','Ad|2B54000 1C54000'],
  'Poster reported 180 BB effective; equal effective stacks are used because individual stacks were not specified. No reliable villain stats.','Balanced',['A sufficiently balanced river potting range can contain bluffs, so a strong full house may call.','Fold when large bets are concentrated on aces full; three jacks in your hand limit other full-house combinations.'],108000,'Poster reports a call and opposing Ac Qh 6h 3s, making aces full of threes and beating jacks full.'),
 topic('ip-aces-threebet','PLO100: aces and side cards in position','Preflop pressure','plo100-3-bet-pot-ip-over-pair-tptk-line-check-785592','2010-05',1,[13360,9030,4150,29330,25720,11720],[50,100],'Ad Kh Ah 8h',[
  '|4F 5F 6R350 1R1200'],
  'The published excerpt establishes the opening action; no specific villain read.','Balanced',['Three-bet strong aces in position for value and to narrow the field.','Consider flatting some weaker-suited aces when the opener is tight and stacks are deep; avoid assuming all aces are equally playable.'],500),
 topic('kings-call','PLO50: single-suited kings facing an early raise','Preflop pressure','plo50-value-bet-turned-crying-fold-403382','2009-02',5,[9480,5000,5685,8535,6125],[25,50],'Ks Kd 7c Qc',[
  '|4R150 5C150'],
  'Opponent reported 29/11/2.6 with little history; sample size absent.','Tight-aggressive',['Call in position with playable kings and suited side cards when the price is reasonable.','Avoid inflating the pot against a tight early opening range with less coordinated side cards.'],225),
 topic('jacks-blind-defense','PLO50: double-suited jacks defending the big blind','Preflop pressure','plo50-should-i-get-flop-358831','2008-12',3,[3920,9200,4925,4130,7975],[25,50],'Jh 5h Js 8s',[
  '|4R175 5F 1F 2C150 3C125'],
  'No reliable statistics. The source reports the flop but does not give the small blind’s next action in the accessible excerpt; stop at the preflop call.','Balanced',['Call a discounted big-blind price with double-suited jacks that can improve in several ways.','Fold if playing out of position against two strong ranges makes the weaker side cards too costly.'],400),
 topic('iso-top-two','PLO25: top two with backdoors after isolating','Multiway value','plo25-i-haz-position-lots-flop-pieces-962800','2011-01',1,[2552,3470,6317,7752,2711,4972],[10,25],'9s 6s 4d 7d',[
 '|4F 5F 6C25 1R110 2F 3F 6C85','6d 3c 7s|6X 1B175 6R780 1?'],
 'CO reportedly 21/7 over only 14 hands; blinds described as aggressive but not frequent reraisers.','Tight-passive',['Call using position and improvement potential if the range includes draws.','Fold if a tight player pot-raises only big made hands and dominating draws.'],1210),
 topic('four-way-top-set','PLO25: top set in a four-way three-bet pot','Multiway value','plo25-top-set-4way-852764','2010-08',1,[2987,2606,2505,1874,2395],[10,25],'Ad 4s Ks As',[
 '|4F 5R75 1R260 2C250 3C235 5C185','Ac 3d 2s|2X 3X 5X 1X','Qs|2X 3B675 5F 1C675 2C675','5c|2X 3B500 1C500'],
 'No specific opponent read supplied.','Balanced',['Call the inexpensive river bet when your set can beat weaker value or bluffs.','Fold against a population that underbluffs multiway and holds many wheel/straight combinations.'],3565),
 topic('deep-dry-topset','PLO10: top set on a dry flop against two reraisers','Multiway value','plo10-top-set-dry-flop-deep-998240','2011-03',5,[1970,1652,1159,346,2277,1000],[5,10],'5h 6d Kh Kc',[
 '|4C10 5C10 6R55 1R200 2F 3F 4F 5C190 6C145','2h Kd 5c|5X 6X 1B445 5?'],
 'CO reported 22/15 over 163 hands, BTN 29/25 over 68.','Tight-aggressive',['Raise to build the pot with top set before turn draws become available.','Call on a relatively dry board to retain the other player and possible later bluffs.'],1070),
 topic('rundown-blind-reraise','PLO25: rundown out of position facing limp-reraise','Preflop pressure','plo25-6-max-preflop-decision-396831','2009-01',3,[3403,2360,5650,1485,2335,3950],[15,25],'Th 8c 9c 6h',[
 '|4F 5C25 6R115 1F 2C100 3C90 5R575 6C460 2F 3?'],
 'Poster reports MP around 35/12, CO around 55/20; sample unspecified.','Loose-aggressive',['Call if double-suited connectivity can realize equity at this price.','Fold when the limp-reraise is strong and playing out of position against a second caller creates costly uncertainty.'],1380),
 topic('aa-threebet-three-barrels','PLO200: top set facing three streets on a straight board','Bluff-catching','plo200-aa75ds-3bet-pot-565095','2009-08',2,[20060,21385,33530,19800,9800,20000],[100,200],'Ac 7c Ad 5d',[
 '|4F 5F 6F 1R400 2R1400 3F 1C1000','As Qh Td|2X 1B2000 2C2000','5s|2X 1B4200 2C4200','Kd|2X 1B3000 2C3000'],
 'Opponent reportedly 32/27, 10.3% three-bet over roughly 120 hands.','Loose-aggressive',['The small river size can warrant a call if this opponent thin-value bets or bluffs often.','Fold if even a small third barrel strongly represents a straight after the king.'],18400),
 topic('deep-hu-trips','PLO200 HU: low trips facing a continuation bet','Heads-up pressure','plo200-hu-semideep-858428','2010-08',1,[64645,43875],[100,200],'3s 4s Qh Kh',[
 '|1R400 2R1200 1C800','4d 4h Td|2B1800 1C1800'],
 'No player statistics in the accessible prefix.','Balanced',['Call trips in position to retain bluffs and weaker pairs.','Raise selectively against players who continue too widely, but beware higher trips and full houses at deep stacks.'],4200),
 topic('deep-top-set-vs-wrap','PLO200: top set facing turn pot pressure','Redraws','plo200-top-set-straight-board-fd-416157','2009-02',5,[26050,19800,11600,27545,46800],[100,200],'8s 8d Jc Td',[
 '|4R700 5C700 1C700 2F 3F','5h 4s 8h|4X 5B1800 1R7200 4F 5C5400','Js|5X 1B16600 5R33200'],
 'Poster reports the opponent had been quiet for about ten hands, an extremely small sample.','Balanced',['Raise when set plus improvement can justify the effective stack and draw-heavy range.','Call or fold rather than assume the set leads a large turn bet on a straight-heavy board.'],33400,'The published hand reports a $529 payout to BTN, who showed 7h Qh Qc 6d.'),
 topic('broadway-multiway-raise','PLO25: broadway combination draw facing a large flop raise','Draw discipline','plo25-akqtss-519504','2009-06',2,[5485,3864,1840,6175,2543,12933],[10,25],'Kh Td Qh As',[
 '|4R85 5F 6F 1C85 2C75 3F','7h Jh Ks|2B275 4C275 1R1275 2?'],
 'No individual villain history supplied.','Balanced',['Continue with a substantial straight draw and hearts if the price and range justify it.','Respect multiway raises and discount non-nut hearts and potentially dominated outs.'],2105),
 topic('wrap-river-second-nuts','PLO25: non-nut straight after barreling a wrap','Thin value','plo25-non-nut-part-wrap-gets-there-otr-838653','2010-07',3,[2475,2470,3865,2285,1800,4505],[10,25],'9s 9c 6c 8c',[
 '|4F 5F 6C25 1F 2C15 3X','Jd 5s 7c|2X 3B75 6F 2C75','2c|2X 3B225 2C225','8d|2X 3?'],
 'Opponent called two streets; poster had no other reliable read.','Loose-passive',['Bet for value if lower straights and bluff-catchers call frequently.','Check behind against a range with enough higher straights and few worse calls.'],675),
 topic('river-flush-arrives','PLO200: river completes a flush against a persistent caller','Thin value','plo200-200bb-deep-river-spot-when-flush-hits-527701','2009-07',4,[43970,3800,29940,36715,64960,7080],[100,200],'9d Th 7c Tc',[
 '|4R700 5F 6F 1R2100 2F 3F 4C1400','9s 8h 6d|4B3300 1C3300','As|4B8500 1C8500','5s|4?'],
 'Opponent reportedly 25/18 over about 1,000 hands and willing to call the poster down lightly.','Loose-passive',['A thin value bet can work when the opponent calls lower straights or sets despite the spade.','Check if the river improves a large share of the calling range and stronger hands dominate calls.'],28100),
 topic('hu-second-nut-flush','PLO200 HU: second-nut flush facing a pot-raise','Bluff-catching','plo200-hu-puke-spot-w-2nd-nuts-826094','2010-07',2,[49280,21780],[100,200],'Th Qd 7d Jc',[
 '|1C100 2R600 1C400','2d 5s 6h|2B800 1C800','Ad|2B2100 1C2100','9d|2B5500 1R23500 2?'],
 'Poster describes an opponent who plays loosely and rarely raises; no sample size supplied.','Loose-passive',['Call only if the large raise includes enough worse flushes or bluffs given the effective price.','Against a genuinely passive opponent, a near-pot river raise frequently represents the nut flush.'],36000),
 topic('lower-straight-river','PLO25: low straight facing a pot-sized river lead','Bluff-catching','plo25-low-end-striaght-facing-overbet-799795','2010-06',1,[2717,1065,3463,2747,2475],[10,25],'5s 9s 9d Js',[
 '|4F 5F 1C25 2C15 3X','Qs Td Ks|2X 3B75 1R300 2F 3C225','5c|3X 1B337 3C337','4h|3B1349 1?'],
 'No reliable opponent read. The river wager is exactly pot, not an overbet.','Balanced',['Call if missed spades and failed set improvements bluff enough.','Fold against a value-heavy river lead when the higher straight is credible.'],2698),
 topic('paired-board-nut-flush','PLO200: nut flush on a paired board facing near pot','Bluff-catching','plo200-river-spot-vs-unknown-387153','2009-01',1,[20000,12740,18060,27140,13430],[100,200],'2d Qc Ac As',[
 '|4C200 5F 1R900 2C800 3F 4C700','4d Tc 4c|2X 4X 1B1800 2C1800 4F','5c|2X 1X','Ks|2B6300 1?'],
 'Poster reports an unknown opponent entering many hands preflop.','Loose-passive',['Call if trips and weaker flushes can be bet for value or missed hands bluff.','Fold if a passive player uses this large size mostly for full houses.'],12800),
 topic('counterfeited-two-pair','PLO25: two pair counterfeited in a three-bet pot','Pot control','plo25-3bet-pot-good-flop-meh-turn-225429','2008-06',2,[2645,2500,290,1980,3775],[10,25],'Qc Kh 3h Ac',[
 '|4F 5F 1R85 2R280 3F 1C195','Qd 3c 6d|2B585 1C585','6s|2?'],
 'Opponent reported 37/8/2.33 over a reportedly reasonable but unspecified sample.','Loose-passive',['Bet if the caller folds enough missed draws and smaller pairs on the paired turn.','Check when worse hands rarely call and a six or stronger overpairs dominate continuation.'],1755),
 topic('trips-turn-barrel','PLO25: trips after a pot-sized flop bet','Pot control','plo-25-shut-down-turn-536410','2009-07',5,[2500,1224,1776,5102,2777],[10,25],'6h Qc Qh 5d',[
 '|4F 5R85 1C85 2F 3C60','Tc 5s 5h|3X 5B265 1C265 3F','2d|5?'],
 'No opponent-specific stats reported.','Balanced',['Bet your trips for value if weaker hands and draws call again.','Check to induce bluffs or avoid a large pot against stronger trips and full houses.'],795),
 topic('paired-river-thin-value','PLO50: river value after checking back a flush turn','Thin value','plo50-bet-river-758753','2010-04',1,[5700,8410,8280,4770,18280,5000],[25,50],'7h 6s 9h Ts',[
 '|4F 5C50 6R225 1C225 2F 3F 5C175','Td 8h 2d|5X 6B500 1C500 5F','Ad|6X 1X','2c|6X 1?'],
 'Opponent reportedly 23/10 over 100 hands.','Tight-passive',['Consider a thin bet if worse pairs call and the checked turn weakens the range.','Check behind when the flush and paired board make value calls from worse hands unlikely.'],1750),
 topic('bare-nut-straight','PLO25: nut straight without redraws against a regular','Redraws','plo25-sh-nuts-vs-reg-863613','2010-08',1,[2525,2500,2500,2348,3805],[10,25],'7d Qc 6s 9c',[
 '|4F 5F 1R85 2C75 3F','4s 3d 5s|2B186 1?'],
 'Opponent reportedly 29/22 over 154 hands, described as a regular.','Tight-aggressive',['Raise for value and protection before a flush or higher straight becomes possible.','Call in position when a raise mostly runs into strong redraws and you can reevaluate safer turns.'],381),
 topic('nut-flush-turn-raise','PLO25: nut flush and set redraw facing a turn raise','Multiway value','plo25-rush-line-check-710251','2010-02',3,[2900,3880,5247,1358,5243,2406],[10,25],'5h Tc Ac 5d',[
 '|4C25 5C25 6F 1F 2C15 3X','5c 4s 7c|2B55 3C55 4C55 5F','6c|2X 3B132 4F 2R300 3R1165'],
 'No specific opponent statistics in the published hand.','Balanced',['Raise the made nut flush with a set redraw while worse flushes can continue.','A call can retain bluffs, but many river changes risk losing value.'],697),
 topic('deep-top-two-lead','PLO25: deep top two facing a turn lead','Multiway value','plo-25-all-right-887824','2010-09',5,[4135,4559,604,3226,5051,800],[10,25],'Qc Ac 6s 7d',[
 '|4F 5R85 6C85 1C85 2C75 3C60','Qd Ah 6h|2X 3X 5B400 6F 1F 2C400 3F','3s|2B1000 5R2800'],
 'No reliable opponent statistics.','Balanced',['Raise against weaker two pair and draws if the range is wide enough.','Call or fold when deep and a turn lead is concentrated on sets or strong redraws.'],2225),
 topic('paired-board-pair','PLO25: pair plus draws on a paired board in a multiway pot','Pot control','plo25-good-bad-524770','2009-07',2,[3273,2197,2500,1541,2475,3130],[10,25],'Td Jh Ac Qh',[
 '|4C25 5F 6C25 1C25 2R150 3F 4C125 6C125 1C125','Kh Jc Kd|2B312'],
 'Opponent described as ordinary; indexed excerpt does not establish the button response after the later raise, so stop at the lead.','Balanced',['A small bet can deny equity to weak hands on a paired board.','Check when several opponents have a credible king and your jack is a marginal made hand.'],625),
 topic('zoom-turn-draw','PLO2: paired-board draw facing a large turn raise','Draw discipline','https://forumserver.twoplustwo.com/38/omaha/quick-checkup-thread-plo-flavour-569230/index230.html','2012-12',6,[127,190,120,233,227,247],[1,2],'Ts 5d Qd 7s',[
 '|4F 5F 6R7 1C7 2F 3F','8h 8s 6s|6B10 1C10','9d|6B24 1R108 6?'],
 'Unknown opponent in fast-fold PLO.','Balanced',['Consider the price and actual straight or flush improvement possibilities.','Fold when a large raise on a paired board can already represent trips or a full house.'],169),
 topic('set-blocker-bluffcatch','PLO100: bottom set and straight blockers facing river shove','Nut blockers','plo100-river-bluff-catcher-caution-blockers-421219','2009-02',5,[11420,13025,10300,9585,11110],[50,100],'7c 8c 8s 7h',[
 '|4F 5R300 1C300 2C250 3C200','2h 9d 7s|2X 3X 5B700 1C700 2C700 3F','Ks|2X 5B2100 1C2100 2C2100','Td|2X 5X 1B8320 2F 5?'],
 'Opponent reported 65/17 over 200 hands, relatively less aggressive postflop.','Loose-passive',['Blockers reduce some strong straight combinations; consider whether enough missed hands bluff this size.','Fold if a loose caller is unlikely to turn missed hands into a big multiway bluff.'],17920),
 topic('hu-blocker-raise','PLO100 HU: river blocker raise after checking turn','Nut blockers','plo100-hu-good-river-bluff-556813','2009-08',1,[17385,20175],[50,100],'7s 8h Ts 8s',[
 '|1R300 2C200','7c 3s Jd|2X 1B400 2C400','4c|2X 1X','6d|2B700 1R2700'],
 'Poster reports opponent defended frequently, floated flops and bet rivers after checked turns.','Loose-aggressive',['Raise as a selective bluff if blockers and opponent fold tendencies support it.','Call or fold rather than bluff-raise when the opponent can have many low straights that will not fold.'],2100),
 topic('plo400-triple-barrel','PLO400: triple-barrel bluff against a wide caller','Nut blockers','plo400-kamikaze-bluff-vs-same-fish-827298','2010-07',4,[90007,21560,91773,89230],[200,400],'Jc Td 7c Qh',[
 '|4R1400 1F 2F 3R4400 4C3000','7s 6h 5h|3X 4B6750 3C6750','4s|3X 4B16875 3C16875','9s|3X 4B56250'],
 'Poster describes a wide caller with infrequent three-bets and few large bluffs. Converter labels are inconsistent; seats follow the explicitly posted blinds and action order.','Loose-passive',['A large river bluff can exploit a player who gets to the river wide and folds to strong pressure.','Check if a sticky caller will not fold enough and Hero lacks the nut-flush blocker.'],56250,'The published line records a river fold; no opposing cards are known.'),
 topic('topset-three-barrels','PLO200: top set against three barrels on a connected board','Bluff-catching','plo200-topset-bdfd-can-i-do-anything-else-832568','2010-07',5,[48295,37200,40000,60755,26230],[100,200],'Ad 9c 9d 2c',[
 '|4F 5R700 1C700 2F 3C500','9s 7c 6h|3X 5X 1B2200 3F 5C2200','3c|5X 1B6600 5C6600','Qh|5X 1B5300 5C5300'],
 'Poster reports early 60/30 stats and a note about small bluffs. Converter blind labels are normalized by the actual posted blinds.','Loose-aggressive',['Call a modest size if the opener can bluff or thin-value bet on the river.','Fold if even a small third barrel represents a straight often enough.'],25100),
 topic('plo400-vs-nit','PLO400: overpair and two spades against a tight turn bettor','Draw discipline','https://forumserver.twoplustwo.com/38/omaha/hsplo-quick-checkup-thread-797035/index34.html','2010-11',2,[142650,75950,47670,86000,80900,29100],[200,400],'Qs Qh Ad Ts',[
 '|4R1200 5F 6C1200 1C1200 2C1000 3F','2s 5s 2c|2X 4X 6B3600 1F 2C3600 4F','Tc|2X 6B12400 2?'],
 'Poster described villain as tight over 92 hands.','Tight-aggressive',['A tight pot-sized turn bet on the paired board may justify folding a weak bluff-catcher.','Continue only if the opponent has enough semi-bluffs or worse value and your improvement is clean.'],24800),
 topic('counterfeit-top-two-200','PLO200: counterfeited top two facing a turn barrel','Pot control','plo200-turn-line-w-counterfeited-top2-498946','2009-06',4,[27565,19300,20545,27600],[100,200],'6d Qd Qs Tc',[
 '|4R600 1C600 2F 3C400','6c 3s Th|3X 4B1500 1R4600 3F 4C3100','3c|4X 1B5200 4?'],
 'Poster expected an aggressive flop-raising range with wraps and sets; no quantified sample.','Aggressive',['Call when the aggressive opponent barrels many draws after the board pairs.','Fold if the paired turn strongly favors trips, full houses and higher overpairs.'],16300),
 topic('middle-set-8handed','PLO200: middle set becomes a full house','Thin value','plo200-middle-set-flop-5249','2007-09',7,[50335,6475,35350,16050,20000,34660,43470,23280],[100,200],'8s 7s 9s 9d',[
 '|4F 5C200 6F 7C200 8C200 1F 2C100 3X','4c 9c Kd|2X 3X 5X 7B800 8F 2F 3F 5R3350 7C2550','Kh|5B7400 7R29600'],
 'No reliable villain history.','Balanced',['Raise for value against trips and lower full houses when they can call.','Call if the opponent mostly bets king-high full houses or bluffs that will fold to a raise.'],15100),
]
