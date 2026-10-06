# Slot proposal — 32 board components

What each board component would expose as a Figma component property, so a brief
fills it with `setProperties()` instead of the plugin guessing which text to rewrite.

**93 bindings across 32 components. 7 need a decision (marked ⚠).**

Only the node that actually varies is bound. `UP TO`, `EXTRA`, `%`, `OFF` and
`& More` are the board's own typography and are left alone — which is why a
split offer is easier to bind, not harder: `75` is already its own node.

| board / format | bindings | left alone |
|---|---|---|
| **SC26_0015** hero | CTA, Offer `$75 OFF`, Qualifier `Sitewide, valid on orders` | `EXTRA` |
| SC26_0015 1x1 / 4x5 / 9x16 | Offer, Qualifier | `EXTRA` |
| **SC26_0025** hero | CTA, Offer `$75 OFF`, Qualifier | `EXTRA` |
| SC26_0025 1x1 / 4x5 / 9x16 | Offer `$75 OFF`, Qualifier `Orders $300+` | `EXTRA` |
| **SC26_0027** hero | Offer `60% OFF`, SaleName `MEMORIAL DAY SALE`, CTA | `UP TO` |
| SC26_0027 1x1 / 4x5 / 9x16 | SaleName, Offer | `UP TO` |
| **SC26_0047** hero | Offer `75 % OFF`, Qualifier `Ski, snowboard…`, EndDate `Ends 2/2`, CTA, SaleName `FLASH SALE`, Urgency `4 DAYS ONLY` | `UP`, `TO` |
| SC26_0047 1x1 | Offer, Urgency | `UP`, `TO`, `& MORE` |
| SC26_0047 4x5 / 9x16 | Offer, SaleName, Urgency | `UP`, `TO`, `& MORE` |
| **SC26_0054** hero | EndDate, SaleName `Labor Day Sale`, Offer `60% OFF`, CTA | `UP TO` |
| ⚠ SC26_0054 1x1 / 4x5 / 9x16 | SaleName `DAY SALE`, Offer | **`Labor` unbound — half the name** |
| ⚠ **SC26_0055** hero | EndDate, SaleName `FLASH SALE`, CTA, Offer `75` | **`LABOR DAY` unbound — half the name** |
| ⚠ SC26_0055 1x1 / 4x5 / 9x16 | SaleName `FLASH SALE`, Offer `75% OFF` | **`Labor Day` unbound** |
| **SC26_0058** hero | EndDate ×2, CTA, Offer `20% OFF`, Code `CODE AUTUMN20`, Urgency `3 DAYS ONLY` | `EXTRA` |
| SC26_0058 1x1 / 4x5 / 9x16 | Offer `EXTRA 20% OFF`, Code, CTA | `& More` |
| **SC26_0060** hero + all socials | Offer, Code, Urgency, CTA | — (nothing unbound) |

## The 7 that need a decision

All the same question. On SC26_0054 and SC26_0055 the sale's name is set as two
text nodes — `Labor` + `DAY SALE`, `LABOR DAY` + `FLASH SALE` — because the two
halves are styled differently. Binding only one half of a two-part name would
write the brief's name into the second node and leave `Labor` in front of it.

Three ways to go, per board:

1. **Bind both halves** as `SaleName` and `SaleName 2`. The brief would have to
   supply two parts, or the second is emptied. Honest but awkward.
2. **Bind neither.** The name stays as the board set it and only the offer,
   dates and code change. Safest; a Labor Day board stays visibly Labor Day.
3. **Skip these two boards** for named-sale briefs and ground them in SC26_0027,
   whose name is one node (`MEMORIAL DAY SALE`) and binds cleanly.

## Also worth knowing

**SC26_0058's hero has two `Ends 2/2` badges**, proposed as `EndDate` and
`EndDate 2`. Both would get the same value unless you want one left alone.

**SC26_0060 is the clean one** — four bindings, nothing unbound, on all four
formats. It is the only board whose text layers are named by role
(`Headline`, `Subhead`, `Eyebrow`, `Shop Now`).

## What happens on approval

For each approved component: `addComponentProperty(name, 'TEXT', current)` and
`componentPropertyReferences = { characters: key }` on the bound node. Proven on
SC26_0060's hero already — the four properties exist there now.

Then `fill.ts` is replaced: a brief calls `setProperties()` on the declared
slots and touches nothing else. No pattern matching, no guessing which node is
the offer, and nothing can land on a logo or a phone frame.
