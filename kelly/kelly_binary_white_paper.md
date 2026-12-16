# Kelly Sizing for Single and Multi-Event Cricket Portfolios

## Binary-event benchmark with independent and dependent cricket examples

### Abstract

This paper develops a log-optimal staking model for one binary wager and extends it to two independent matches under parallel placement, staggered entry with an earlier bet still open, and sequential placement after the earlier match settles. For a single wager with decimal odds \(O>1\), win probability \(p\), and net odds \(b=O-1\), the full-Kelly fraction is \(f_K=\max\{0,(Op-1)/(O-1)\}\). For two parallel positions with stakes expressed as fractions of the same initial bankroll, terminal wealth depends on four joint outcome states. The portfolio objective is expected log terminal wealth over those states, with probabilities factorizing under independence. Its first-order conditions are coupled: separately optimal single-match fractions do not, in general, produce the joint optimum. A symmetric numerical example shows why parallel stakes must be optimized jointly. We distinguish simultaneous positions, staggered entry while an earlier bet remains open, and sequential bets placed after prior settlement. A same-match IPL example uses a small historical sample to show how positive dependence between an RCB win and a Kohli 25+ runs outcome changes the portfolio stake. The baseline models assume known probabilities, fixed accepted odds, binary settlement, and independence across matches; the same-match example instead uses an empirical joint distribution.

**Author:** Spoda risk  
**Date:** 16 December 2026

**Keywords:** Kelly criterion; sports betting; portfolio sizing; independent events; logarithmic utility; fractional Kelly

## Contents

1. [Introduction](#1-introduction)
2. [One binary cricket wager](#2-one-binary-cricket-wager)
3. [Deriving the single-event Kelly fraction](#3-deriving-the-single-event-kelly-fraction)
4. [Two independent matches placed in parallel](#4-parallel-betting-on-two-independent-matches)
5. [Adding a second bet while the first remains open](#5-staggered-entry-while-the-first-bet-remains-open)
6. [Betting after the first match settles](#6-sequential-betting-after-the-first-match-settles)
7. [Practical implementation](#7-from-model-to-live-betting)
8. [More matches and dependent cricket markets](#8-extension-to-more-events-and-dependence)
9. [Conclusion](#9-conclusion)

## 1. Introduction

Bet sizing is a decision problem conditional on a probability forecast and a payoff schedule. The Kelly criterion selects the fraction of wealth that maximizes expected logarithmic growth. It does not estimate probabilities, establish that an apparent edge is real, or guarantee profit. Its recommendation is optimal only relative to the supplied probabilities, payoff model, objective, and constraints.

We first establish the single-event binary benchmark. We then consider two matches that settle independently under simultaneous placement, staggered entry while the first bet remains open, and placement after the first match settles. The parallel case matters for a betting portfolio: all open stakes compete for the same capital, and terminal wealth depends on the joint win/loss state. When a second bet is placed while the first remains open, its stake is optimized conditional on that existing exposure. If the first match has already settled, the next stake is scaled to the updated bankroll. Independence does not remove coupling in the open-position portfolio objective.

The paper's main result is a four-state expected-log objective for two binary positions and its corresponding coupled first-order conditions. A worked example compares joint optimization with the common shortcut of applying each match's standalone Kelly fraction independently. We distinguish a second bet placed while the first remains open from a second bet placed after the first match settles.

## 2. One binary cricket wager

Let \(W>0\) be bankroll immediately before a wager. The stake is \(s=fW\), where \(0\le f<1\). Let \(O>1\) be decimal odds inclusive of returned stake, and define net odds \(b=O-1\). The selected outcome wins with probability \(p\), where \(0<p<1\). Terminal wealth is

$$
W_1=\begin{cases}
W(1+bf), & \text{with probability }p,\\
W(1-f), & \text{with probability }1-p.
\end{cases}
$$

The expected net profit is \(s[pb-(1-p)]\). The break-even probability at the offered odds is \(p_0=1/O\); a positive expected return requires \(p>p_0\). This threshold is not an estimate of the true probability.

We assume fixed accepted odds, binary settlement, no push, void, dead heat, commission, tax, or other adjustment, and a position held to settlement. The probability \(p\) is treated as an input. Cash-out or buying the opposite outcome during play changes the payoff model.

## 3. Deriving the single-event Kelly fraction

For log utility, expected log terminal wealth relative to the initial bankroll is

$$g(f)=p\log(1+bf)+(1-p)\log(1-f).$$

Its derivatives are

$$g'(f)=\frac{pb}{1+bf}-\frac{1-p}{1-f},\qquad
g''(f)=-\frac{pb^2}{(1+bf)^2}-\frac{1-p}{(1-f)^2}<0.$$

Strict concavity gives a unique optimum. If \(g'(0)\le0\), the optimal stake is zero. Otherwise, solving \(g'(f)=0\) yields the Kelly fraction

$$f_K=\frac{bp-(1-p)}{b}=\frac{Op-1}{O-1}.$$

Including the no-bet boundary, the fraction is \(\max\{0,f_K\}\). For a hypothetical IPL fixture, suppose Mumbai Indians are offered at decimal odds \(O=2.00\), our model assigns a win probability \(p=0.55\), and the bankroll is \(W=\$10{,}000\). The break-even probability is \(1/O=0.50\), so the estimated edge is five percentage points. Kelly stakes \(f_K=(2.00\cdot0.55-1)/(2.00-1)=0.10\), or \$1,000. A win leaves \$11,000; a loss leaves \$9,000. The expected net profit is \(0.55(\$1{,}000)-0.45(\$1{,}000)=\$100\). This is a teaching example, not a forecast or a claim about actual IPL odds. The two possible settled outcomes are:

| Cricket outcome | Probability | Ending bankroll | Profit or loss |
|---|---:|---:|---:|
| Mumbai Indians win | 0.55 | $11,000 | +$1,000 |
| Chennai Super Kings win | 0.45 | $9,000 | -$1,000 |
| Expected net profit | — | — | $100 |


### Fractional Kelly

Fractional Kelly scales the full-Kelly fraction by a policy parameter \(\alpha\in[0,1]\):

$$f_\alpha=\alpha\max\{0,f_K\}.$$

For \(\alpha=0.5\), the example stake is \$500. Fractional Kelly is a transparent scale-down of the log-optimal stake. It is not, by itself, a calibrated measure of a user's risk preference. Risk limits and uncertainty adjustments should be specified separately from the Kelly calculation.

## 4. Parallel betting on two independent matches

Consider two hypothetical IPL fixtures, indexed by \(i\in\{1,2\}\): Match A is Mumbai Indians vs Chennai Super Kings, and Match B is Royal Challengers Bengaluru vs Kolkata Knight Riders. For each match, the selected outcome is that the first named team wins. The fixtures, probabilities, and odds are illustrative, not live predictions or historical estimates. In match \(i\), the selected outcome wins with probability \(p_i\), is offered at decimal odds \(O_i\), and has net odds \(b_i=O_i-1\). Let \(X_i\in\{0,1\}\) indicate a win. Assume \(X_1\) and \(X_2\) are independent. Place both stakes before either result is known, with stake \(s_i=f_iW\) from the same initial bankroll.

The total terminal wealth, after both bets settle, is

$$W_2=W-s_1-s_2+O_1s_1X_1+O_2s_2X_2.$$

Define the outcome and weight vectors \(\mathbf X=(X_1,X_2)^T\), \(\mathbf f=(f_1,f_2)^T\), the odds matrix \(D=\operatorname{diag}(O_1,O_2)\), and \(\mathbf 1=(1,1)^T\). Then the net-return vector is \(\mathbf r(\mathbf X)=D\mathbf X-\mathbf 1\), and normalized terminal wealth is

$$R_P(\mathbf X;\mathbf f):=\frac{W_2}{W}=1+\mathbf f^T\mathbf r(\mathbf X)=1+\mathbf f^T(D\mathbf X-\mathbf 1).$$

The four possible states are realizations of the random vector \(\mathbf X=(X_1,X_2)^T\). They are scenarios over which expected log wealth is evaluated, not four separate Kelly decisions. The decision is one weight vector \(\mathbf f=(f_1,f_2)\), chosen jointly for the portfolio:

| Match 1 | Match 2 | State probability under independence | Terminal bankroll multiple |
|---|---|---:|---:|
| Win | Win | \(p_1p_2\) | \(1+b_1f_1+b_2f_2\) |
| Win | Loss | \(p_1(1-p_2)\) | \(1+b_1f_1-f_2\) |
| Loss | Win | \((1-p_1)p_2\) | \(1-f_1+b_2f_2\) |
| Loss | Loss | \((1-p_1)(1-p_2)\) | \(1-f_1-f_2\) |

A sufficient feasibility constraint is \(f_1\ge0\), \(f_2\ge0\), and \(f_1+f_2<1\), which keeps wealth positive even when both bets lose. Product stake caps or protected reserves may impose tighter constraints.

The parallel log-optimal portfolio chooses one vector \(\mathbf f^*\) to maximize expected log terminal wealth across the four states:

$$\mathbf f^* = \arg\max_{\mathbf f\in\mathcal F} G_P(\mathbf f),\qquad G_P(\mathbf f)=\sum_{\mathbf x\in\{0,1\}^2}\pi(\mathbf x)\log\left[1+\mathbf f^T(D\mathbf x-\mathbf 1)\right],$$

where \(\pi(\mathbf x)=\prod_{i=1}^2p_i^{x_i}(1-p_i)^{1-x_i}\). At an interior optimum, the vector first-order condition is

$$\nabla G_P(\mathbf f)=\sum_{\mathbf x}\pi(\mathbf x)\frac{D\mathbf x-\mathbf 1}{1+\mathbf f^T(D\mathbf x-\mathbf 1)}=\mathbf 0.$$

This is a two-equation system for the two components of \(\mathbf f\). Each weight appears in every state’s wealth through the common denominator. This is why optimizing each match in isolation and simply adding those stakes need not give the simultaneous portfolio optimum. The objective is concave over the feasible region; when the event returns span both positions, the interior optimum is unique.

### Does each match need positive expected value?

For a one-dollar stake on match \(i\), expected net profit is

$$\mathbb E[r_i]=p_iO_i-1.$$

Thus, positive expected value at the offered odds means \(p_i>1/O_i\). Kelly is still mathematically defined when this condition fails; its optimal recommendation for that independent bet is zero.

The same conclusion holds when another independent bet is already in the portfolio. Hold the other stake weights fixed and write their state-dependent wealth as \(R_{-i}>0\). Because match \(i\) is independent of the other matches, the initial slope from adding a small stake in match (i) is

$$\left.\frac{\partial G}{\partial f_i}\right|_{f_i=0}=\mathbb E\left[\frac{r_i}{R_{-i}}\right]=\mathbb E[r_i]\,\mathbb E\left[\frac{1}{R_{-i}}\right].$$

The second factor is positive. Therefore, if \(p_iO_i-1\le0\), this slope is nonpositive; concavity means increasing that stake cannot improve expected log wealth. With no binding portfolio constraint that excludes a positive stake, each independent position receives a positive Kelly allocation only when it has positive expected value. Positive expected value does not mean applying standalone Kelly fractions separately: the parallel portfolio still chooses its stakes jointly, as the example below shows.

This result relies on independence. A negative-EV position can sometimes hedge an existing exposure when its payoff is sufficiently negatively related to the portfolio. That is a dependent portfolio problem and must be evaluated from the joint settlement states.

![Four possible joint outcomes evaluated under two candidate vectors of two stake weights](two_match_state_map.svg)

**Figure 1.** Each cell is one possible joint outcome, not a separate Kelly solution. The same two candidate stake vectors are evaluated in every cell: the standalone vector \(\mathbf f=(0.40,0.40)\) and the joint optimum \(\mathbf f^*=(0.3448,0.3448)\). Match outcomes are independent; both stakes share one initial bankroll.

### Worked example

For a transparent IPL illustration, suppose Mumbai Indians win Match A and Royal Challengers Bengaluru win Match B with \(p_1=p_2=0.70\), at decimal odds \(O_1=O_2=2.00\), so \(b_1=b_2=1\). These values are illustrative and are not estimates from a live match. Each match considered alone has a Kelly fraction of 40%. Placing both standalone stakes simultaneously would risk 80% of the initial bankroll.

Independence gives state probabilities \(0.49\) for win-win, \(0.21\) for each mixed state, and \(0.09\) for loss-loss. If both standalone fractions of 40% are applied at once, the four terminal bankroll multiples are \(1.80, 1.00, 1.00, 0.20\). The expected log growth is

$$G(0.40,0.40)=0.49\log(1.80)+0.42\log(1.00)+0.09\log(0.20)\approx0.1432.$$

For the joint optimum, symmetry implies \(f_1=f_2=f\). The first-order condition reduces to

$$\frac{p^2}{1+2f}-\frac{(1-p)^2}{1-2f}=0,$$

so

$$f^*=\frac{p^2-(1-p)^2}{2[p^2+(1-p)^2]}=\frac{p-(1-p)}{2[p^2+(1-p)^2]}\approx0.3448.$$

Thus, the simultaneous joint-Kelly portfolio stakes about 34.48% of bankroll on each match, rather than 40% on each. Its terminal bankroll multiples across the four states are approximately \(1.6897, 1.0000, 1.0000, 0.3103\), and its expected log growth is approximately 0.1517. The joint solution is the optimum for the defined simultaneous objective; the difference is not a universal multiplier that should be applied to all pairs of bets.

### Numerical solution

For two matches, the expectation has only four states, so the objective can be evaluated exactly at every candidate portfolio. The symmetric example above has a closed-form solution because symmetry reduces the two first-order conditions to one equation. For general probabilities and odds, solve the coupled first-order conditions with a constrained numerical optimizer. The objective is concave, so a global optimizer can check the interior and the relevant boundaries, including zero stake on either match and active exposure caps. This is numerical optimization of the exact four-state objective, not Monte Carlo approximation.

### Section 4 conclusion

Parallel Kelly is not the same as solving two single-match Kelly problems and combining the stakes. The two recommendations draw on one bankroll, so the best weights depend on all four joint outcomes. In the general two-match case, a constrained numerical optimizer is the practical solution. It is straightforward to code: evaluate four state probabilities and four wealth values, then optimize two weights.

## 5. Staggered entry while the first bet remains open

Now suppose the first recommendation has been accepted, but match 1 has not settled when match 2 becomes available. The first stake is already committed; the new decision is the size of the incremental second stake. Let \(f_1=s_1/W_0\) be the fixed fraction already staked and let \(u=s_2/W_0\) be the fraction of the original bankroll allocated to the second bet. For \(r_i(X_i)=O_iX_i-1\), terminal wealth across both settlements is

$$\frac{W_2}{W_0}=1+f_1r_1(X_1)+u r_2(X_2).$$

With independent outcomes, the second recommendation maximizes expected log terminal wealth conditional on the already accepted first stake:

$$u^*(f_1)=\arg\max_{u\in\mathcal U(f_1)}G(u\mid f_1),\qquad G(u\mid f_1)=\sum_{x_1,x_2\in\{0,1\}}\pi_1(x_1)\pi_2(x_2)\log\left[1+f_1r_1(x_1)+u r_2(x_2)\right].$$

Here \(\mathcal U(f_1)\) includes \(u\ge0\), any product or user exposure limits, and the requirement that terminal wealth remain positive in every feasible state. A sufficient positivity constraint is \(f_1+u<1\). At an interior optimum, the scalar first-order condition is

$$\frac{\partial G}{\partial u}=\sum_{x_1,x_2}\pi_1(x_1)\pi_2(x_2)\frac{r_2(x_2)}{1+f_1r_1(x_1)+u r_2(x_2)}=0.$$

The objective is concave in \(u\), since

$$\frac{\partial^2 G}{\partial u^2}=-\sum_{x_1,x_2}\pi_1(x_1)\pi_2(x_2)\frac{r_2(x_2)^2}{[1+f_1r_1(x_1)+u r_2(x_2)]^2}<0,$$

so the constrained optimum is unique when both outcomes have positive probability. If the derivative at \(u=0\) is nonpositive, the best incremental recommendation is no second bet. Otherwise, solve the first-order condition subject to the exposure constraints. The standalone Kelly fraction for match 2 is generally not optimal here: it ignores the risk already held in match 1.

For example, suppose Mumbai Indians win the first hypothetical IPL match and Royal Challengers Bengaluru win the second with \(p_i=0.70\), \(O_i=2.00\), and the accepted MI stake is \(f_1=0.40\). Solving the condition above gives \(u^*\approx0.3184\), rather than the standalone \(0.40\). The resulting wealth multiples for win-win, win-loss, loss-win, and loss-loss are approximately \(1.7184, 1.0816, 0.9184, 0.2816\); expected log growth is approximately \(0.1498\). This is an incremental recommendation with the first stake fixed, not a re-optimization of the already accepted bet. All probabilities and odds here are illustrative.

If the outcomes are dependent, replace the product probabilities by their joint distribution \(\pi(x_1,x_2)\). Use probability forecasts conditioned on information available when the second recommendation is made; this includes updating the chance that the open first bet wins and, when outcomes are dependent, using the conditional distribution of \(X_2\). Existing positions and their settlement payoffs should be included in the same state-contingent wealth calculation.

### Section 5 conclusion

The usual shortcut is to apply the second match’s standalone Kelly fraction again. With the first bet still open, that ignores the risk already committed. Keep the accepted first stake fixed and optimize only the incremental second stake against the joint outcomes. In the example, a 40% first stake leads to a second recommendation of about 31.8%, rather than 40%.

## 6. Sequential betting after the first match settles

Now suppose match 1 settles before match 2 is placed. At each stage, stake a fraction of the bankroll available at that time. Let

$$m_i(X_i;f_i)=1+f_i(O_iX_i-1)=1+f_i r_i(X_i)$$

be the wealth multiplier for event \(i\). Wealth compounds multiplicatively:

$$\frac{W_2}{W_0}=m_1(X_1;f_1)m_2(X_2;f_2).$$

Let \(\mathbf X=(X_1,X_2)^T\), \(\mathbf f=(f_1,f_2)^T\), and \(D=\operatorname{diag}(O_1,O_2)\). Define the stage multipliers as a vector using elementwise multiplication \(\odot\):

$$\mathbf m(\mathbf X;\mathbf f)=\mathbf 1+\mathbf f\odot(D\mathbf X-\mathbf 1),\qquad \frac{W_2}{W_0}=\prod_{i=1}^2m_i=\exp\left(\mathbf 1^T\log\mathbf m\right).$$

Here log is applied componentwise. Taking logs turns the product into a sum. Linearity of expectation gives

$$G_S(\mathbf f)=\mathbb E\left[\log\frac{W_2}{W_0}\right]=\sum_{i=1}^2\left[p_i\log(1+b_if_i)+(1-p_i)\log(1-f_i)\right].$$

For fixed stage fractions, the expected-log objective separates into one single-event objective per match by linearity of expectation; independence is not needed for this algebra. Independence does matter for the policy interpretation: the first result provides no information about the second match, so conditioning the second fraction on it cannot improve the optimum. The optimal fractional stakes are therefore

$$f_{i,S}^*=\max\left\{0,\frac{O_ip_i-1}{O_i-1}\right\},\qquad i=1,2.$$

The fractions are fixed across the two stages, but the dollar amount of the second stake is path-dependent:

$$s_1=W_0f_{1,S}^*,\qquad s_2=W_1f_{2,S}^*=W_0m_1(X_1;f_{1,S}^*)f_{2,S}^*.$$

If the first match wins, the second stake is a fraction of the larger updated bankroll; if it loses, the second stake is a fraction of the smaller bankroll. With independent matches and no other constraints, conditioning the second fraction on the first result does not improve the expected-log objective: its optimal fraction remains the standalone Kelly fraction. Dependence, changing odds, or exposure limits can make the second decision state-dependent.

### Comparing the two timing conventions

Use the symmetric example above, with \(p_1=p_2=0.70\) and \(O_1=O_2=2.00\). Sequential betting uses a 40% fraction of current bankroll at each stage and yields wealth multipliers of \(1.96,0.84,0.84,0.36\) across win-win, win-loss, loss-win, and loss-loss. Its expected log growth is \(2[0.70\log(1.40)+0.30\log(0.60)]\approx0.1646\). The parallel strategy instead commits both stakes against \(W_0\), so its wealth is additive across positions and its joint optimum is the vector derived in Section 4. Table 2 compares terminal wealth in each outcome. The different results arise from when capital is committed and whether the second stake can scale with the bankroll after the first settlement.

| Joint outcome | Probability | Parallel standalone vector \(\mathbf f=(0.40,0.40)\) | Parallel joint optimum \(\mathbf f^*=(0.3448,0.3448)\) | Sequential Kelly fractions \( (0.40,0.40)\) of updated bankroll |
|---|---:|---:|---:|---:|
| Win, win | 0.49 | 1.8000 | 1.6897 | 1.9600 |
| Win, loss | 0.21 | 1.0000 | 1.0000 | 0.8400 |
| Loss, win | 0.21 | 1.0000 | 1.0000 | 0.8400 |
| Loss, loss | 0.09 | 0.2000 | 0.3103 | 0.3600 |
| Expected log growth | — | 0.1432 | 0.1517 | 0.1646 |

*Table 2. Terminal wealth as a multiple of initial bankroll. In the sequential column, each 40% stake is sized against the bankroll at that stage.*

### Section 6 conclusion

Once the first match has settled, update the bankroll. If there are no other open positions, the next recommendation is exactly the single-event Kelly calculation applied to the new bankroll. The first result changes the amount available, not the independent second match’s win probability.

## 7. From model to live betting

The formulas take probabilities and accepted odds as inputs. A live system must estimate and validate probabilities out of sample; recompute stakes at accepted prices; define bankroll after accounting for open liabilities and protected funds; and enforce user, bookmaker, liquidity, and product exposure limits. Display the stake and maximum loss before placement. Treat caps as constraints on the theoretical recommendation, not as changes to the probability model.

Recent profit or loss is not a probability estimate and does not change the Kelly fraction in this model. Open positions do matter: they alter terminal wealth in each joint state and should be included in a portfolio objective. Early cash-out or offsetting bets require a richer position and execution model.

## 8. Extension to more events and dependence

For \(n\) independent matches placed simultaneously, the same method extends to a joint state space of \(2^n\) outcomes and a shared bankroll constraint. The state probabilities factorize, while terminal wealth remains a function of all stakes and outcomes. Computation can use the structured independent distribution rather than materializing every state when \(n\) is large.

### A same-match example: RCB win and Kohli 25+ runs

Consider two binary bets in the same hypothetical RCB match: (1) RCB wins, and (2) Virat Kohli scores at least 25 runs. For a transparent comparison, set both decimal odds to \(2.00\). This price assumption isolates the effect of dependence; it is not a claim about an actual bookmaker price. Each stake is a fraction of the same pre-match bankroll and remains open until settlement.

As an exploratory historical illustration, the latest 2026 IPL match log lists 16 RCB matches with Kohli batting. In those 16 matches, RCB won 11; Kohli scored 25 or more in 11; both events occurred in 9. The resulting joint frequency table is:

| Match outcome | Kohli 25+ | Kohli below 25 | Total |
|---|---:|---:|---:|
| RCB win | \(9/16=56.25\%\) | \(2/16=12.50\%\) | \(11/16=68.75\%\) |
| RCB loss | \(2/16=12.50\%\) | \(3/16=18.75\%\) | \(5/16=31.25\%\) |
| Total | \(11/16=68.75\%\) | \(5/16=31.25\%\) | \(1\) |

Let \(X_1\) indicate an RCB win and \(X_2\) indicate Kohli reaching 25. Their empirical marginals are both \(11/16\), while the empirical joint probability is \(P(X_1=1,X_2=1)=9/16\). For two Bernoulli indicators, the Pearson correlation is

$$\rho_{12}=\frac{P(X_1=1,X_2=1)-p_1p_2}{\sqrt{p_1(1-p_1)p_2(1-p_2)}}=\frac{23}{55}\approx0.418.$$

The positive association is visible in the table: both-win and both-lose occur more often than under independence with these same marginals. Under independence, the both-lose probability would be \((5/16)^2=9.77\%\); the observed sample frequency is \(3/16=18.75\%\).

With odds \(2.00\), the net return on either position is \(+1\) if its event occurs and \(-1\) otherwise. Under independence with the same estimated marginal probabilities \(p_1=p_2=11/16\), the exact parallel portfolio has the symmetric optimum

$$f_1^*=f_2^*=\frac{p_1^2-(1-p_1)^2}{2[p_1^2+(1-p_1)^2]}=\frac{24}{73}\approx32.88\%.$$

For the empirical dependent table, symmetry again gives \(f_1=f_2=f\). The two mixed states leave wealth unchanged because one bet wins and one loses at equal odds. The expected-log objective therefore reduces to

$$G(f)=\frac{9}{16}\log(1+2f)+\frac{3}{16}\log(1-2f),$$

and its first-order condition gives

$$f_1^*=f_2^*=f^*=\frac{q_{11}-q_{00}}{2(q_{11}+q_{00})}=\frac{9/16-3/16}{2(9/16+3/16)}=25.00\%.$$

Thus, holding the marginal probabilities and odds fixed, the positive historical association reduces the joint portfolio recommendation from about \(32.9\%\) to \(25.0\%\) per bet. The combined stake falls from \(65.8\%\) to \(50.0\%\) of initial bankroll. In the dependent optimum, a both-lose outcome leaves \(50\%\) of bankroll; the independent-optimum vector would leave about \(34.2\%\). This is the portfolio cost of outcomes clustering in the tails. The one-event Kelly fraction for either marginal alone would be \(2p_i-1=37.5\%\), illustrating why separate single-event recommendations are not the parallel portfolio solution.

**Data and interpretation.** The 16-match frequencies above are transcribed from the [2026 IPL match log for Virat Kohli](https://sports-db.live/ipl/players/virat-kohli), which describes its records as compiled from public sources and notes they may contain errors. This small one-season sample is illustrative, not a stable estimate of future probabilities or correlation. The [Cricsheet IPL archive](https://cricsheet.org/matches/) provides ball-by-ball match data for a broader re-estimation. A production model should define its historical window, handle player non-participation and market settlement explicitly, and validate probabilities out of sample. The assumed \(2.00\) odds are held fixed to isolate dependence; real stake recommendations must use accepted prices and calibrated pre-match probabilities.

Markets within one match are generally dependent. The relevant object is the joint distribution of settlement states and the payoff of each position in each state. Pairwise correlation is a useful summary for this binary illustration, but it does not fully describe joint tail states or more complex settlement rules. Historical cricket data can help estimate joint state probabilities when the markets, settlement rules, information timing, and validation design are specified. The symmetric example above has a closed-form solution; unequal probabilities or odds require a constrained numerical optimizer over the exact four-state objective.
## 9. Conclusion

For a single binary wager, full Kelly maximizes expected log wealth and gives a closed-form stake fraction. For two simultaneous independent matches, probabilities factorize, but the shared-bankroll optimization couples the stakes through the four-state terminal wealth. When adding a second bet while the first remains open, optimize the incremental stake while holding the accepted first stake fixed. If the first match settles before the second bet, size the new stake against updated bankroll. Each timing convention has a distinct wealth equation and optimization. For same-match markets, use joint settlement probabilities: in the RCB–Kohli illustration, positive association raises the both-lose frequency and lowers the jointly optimal stakes relative to an independent benchmark.

## References

Kelly, J. L., Jr. (1956). “A New Interpretation of Information Rate.” *Bell System Technical Journal*, 35(4), 917–926. https://doi.org/10.1002/j.1538-7305.1956.tb03809.x

Thorp, E. O. (1969). “Optimal Gambling Systems for Favorable Games.” *Review of the International Statistical Institute*, 37(3), 273–293. https://doi.org/10.2307/1402118

MacLean, L. C., Thorp, E. O., and Ziemba, W. T. (2010). “Long-Term Capital Growth: The Good and Bad Properties of the Kelly and Fractional Kelly Capital Growth Criteria.” *Quantitative Finance*, 10(7), 681–687. https://doi.org/10.1080/14697680903124651
