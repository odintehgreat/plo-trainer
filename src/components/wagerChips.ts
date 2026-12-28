/** Decorative chip count increases with the amount in big blinds, with a
 * logarithmic cap so even deep-stack all-ins fit between seats and the board.
 * These are not denominations: the exact wager is always displayed separately.
 */
export function wagerChipCount(amount:number,bigBlind:number):number{
 if(!Number.isFinite(amount)||amount<=0)return 0
 const unit=Number.isFinite(bigBlind)&&bigBlind>0?bigBlind:1
 return Math.min(12,Math.max(1,Math.ceil(2*Math.log2(1+amount/unit)-0.5)))
}
