import type {BotProfile,BotStyle} from './bots.ts'

/** Exact preset values at f5920fa (regular policy v1). Policy semantics are
 * unchanged in this iteration; preserve this snapshot for cross-play. If the
 * engine changes, retain/replay its old policy version before comparing. */
export const frozenRegularsV1:Readonly<Record<BotStyle,BotProfile>>={
 Passive:{aggression:.07,fold:.25,archetype:'passive'},
 Balanced:{aggression:.20,fold:.35,archetype:'balanced',weights:{preAgg:.34,preFold:.30,threeBet:.28,flopAgg:.34,flopFold:.35}},
 Aggressive:{aggression:.40,fold:.25,archetype:'aggressive',sizingBias:.2},
 'Tight-passive':{aggression:.08,fold:.55,archetype:'tight-passive'},
 'Loose-passive':{aggression:.08,fold:.12,archetype:'loose-passive'},
 'Tight-aggressive':{aggression:.38,fold:.55,archetype:'tight-aggressive',sizingBias:.1,weights:{preAgg:.43,preFold:.52,threeBet:.38,flopAgg:.40,flopFold:.52}},
 'Loose-aggressive':{aggression:.48,fold:.12,archetype:'loose-aggressive',sizingBias:.3,weights:{preAgg:.52,preFold:.16,threeBet:.5,flopAgg:.5,flopFold:.16}}
}
