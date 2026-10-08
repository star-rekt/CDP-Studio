# Template audit

Every asset on both templates, judged against the eight rules in [server/rules.md](../server/rules.md). Same brief for both, so only the template differs.

**67 assets judged** — 5 ship, 62 fix.

| rule | assets failing | |
|---|---|---|
| 5. Contrast | 37 | 55% |
| 6. Type and graphic size | 35 | 52% |
| 4. Nothing important is cropped | 30 | 45% |
| 7. The photograph is framed | 26 | 39% |
| 2. Rule of thirds | 25 | 37% |
| 3. Copy relates to the subject | 21 | 31% |
| 1. Nothing collides | 20 | 30% |
| 8. Protected copy | 10 | 15% |

## By template

| | assets | clean |
|---|---|---|
| sc26_0060 | 36 | 4 |
| sc26_0047 | 31 | 1 |

The two score alike, so these are studio-wide problems rather than one bad template.

## By format, worst first

| format | failures per asset | assets |
|---|---|---|
| paid-social-4x5 | 4.5 | 4 |
| paid-social-9x16 | 4.5 | 4 |
| email-body | 4.5 | 13 |
| email-hero | 4.4 | 14 |
| paid-social-1x1 | 4.0 | 4 |
| hero-desktop | 3.0 | 2 |
| plp-badging-mock | 2.5 | 2 |
| pdp-badging-mock | 2.0 | 2 |
| cb | 1.0 | 2 |
| cplp-tile | 0.9 | 18 |
| gt | 0.0 | 2 |

## What the findings cluster into

Grouping 200+ findings by the element they name gives four causes, not two
hundred problems.

**Contrast on photography (37).** `& More` on the email hero and the code line
on all three paid-social ratios are small white type sitting on whatever the
photograph happens to be. The hero's bottom scrim was 48% and landing on pale
rock across most of the pool. Strengthened; the social code line still needs
its own backing.

**Type below the 24px floor (35).** Some is ours and fixable. Some is not: the
Patagonia lockup's own sub-line is artwork, not editable text, so it is
`cannotFix` unless the lockup is scaled.

**Cropping (30).** The marquee cut its own words mid-letter at the frame edge.
It now starts flush and fades out at the right, which reads as a band that
continues rather than one that was chopped.

**The one that was our own rule being wrong (9).** `lead overlaps offer by 5px`
was reported on nine assets. That is `lineHeight: size * 0.94` — ordinary tight
display leading, where the line BOXES overlap by a few percent and no ink
touches. Rule 1 compared boxes. Changing the type would have been wrong;
rule 1 now ignores sub-tenth overlaps between runs inside one block.

## On using this as a score

The classifier is stable. The same asset, same code, judged five times returned
`4,5,6` five times. Earlier apparent variance was code changing between runs,
and one comparison that put a classifier run against the slow prose pass.

So a before/after is a real measurement — but a small one is still small. The
email heroes went from 30 failures to 28 after the marquee and scrim changes,
with thirds and copy-to-subject clearing on several. Where a change can be
checked by arithmetic instead, that is better evidence: all seven email tickets
measuring `centre x400, on a third` says more than any verdict.

## Two assets could not be judged

One `email-body` hit the classifier's four-turn ceiling — it is the tallest
asset in the set with the most elements. And `hero-desktop/all/base` does not
exist on SC26_0047; the audit script built its ids from one template and reused
them on the other.
