# Design research and direction

## What was actually looked at

Honest scope: this was a visual survey of gallery results plus product sites, not 80–100 in-depth case studies.
Roughly 80 designs were seen, most of them as gallery thumbnails.

| Source | Access |
|---|---|
| Dribbble (6 searches: personal finance, dark/light expense trackers, bottom navigation, editorial finance, warm budget apps) | Viewed, about 45 loaded shots |
| Behance (fintech mobile app, expense tracker app) | Viewed, about 25 project covers |
| Godly (now recent.design), Land-book | Viewed, first screen only |
| Copilot Money, Monzo, Wise, YNAB, Robinhood websites | Viewed |
| Pinterest | Search returned a blank page without an account |
| Mobbin, Refero | Results hidden behind sign-in |
| Awwwards | Listing opened, but thumbnails never loaded |
| Screenlane | Now redirects to Page Flows, which needs an account |
| Cash App | Blocked in this region |
| Revolut, N26, Nubank, BudgetBakers Wallet, Figma Community | Not visited |

Written sources: Monzo's posts on [building](https://www.monzo.com/blog/how-we-built-the-new-home-screen) and
[measuring](https://monzo.com/blog/how-we-measured-change-aversion-with-our-new-home-screen) its home screen, a
[MacStories review](https://www.macstories.net/reviews/how-i-track-my-expenses-next-for-iphone-and-ipad/) of a keypad-first
expense app, and [Eleken on fintech UX](https://eleken.co/blog-posts/modern-fintech-design-guide).

## What the field looks like

- **Colour has converged.** Black with one lime accent, blue-to-purple gradients, and orange-red gradients cover most shots.
- **The hero is nearly always a balance on a bank card.** This app has no bank card, and its users ask "what did I spend today?".
- **Numbers carry the hierarchy.** The strongest work (Wise, "Daily Spending" by Paperpillar) uses very large figures and little else.
- **Transaction rows are identical everywhere:** round icon, two lines, amount on the right.
- **Entry speed decides whether people keep logging.** The keypad should already be open, and the category optional.
- **Change is costly.** Monzo's main goal for its redesign was to do no harm, so navigation here stays conventional.

## Direction: the khata

Bangladeshi shops keep accounts in a *khata*, a ledger bound in red *salu* cloth with visible thread stitching.
A new one is opened every year at Haal Khata. The app borrows three structural ideas from it, not its texture:

1. **Salu red** owns one large surface per main screen, the cover. Everything below it is quiet ruled paper.
2. **The margin line.** History is laid out like a ledger page, with a red vertical rule between the time column and the entry.
3. **The binding stitch.** Every progress measure (budgets, repayments) is a row of stitches that fills as it is used.
   Marigold is used, coral is over the limit.

### Tokens

| Role | Light | Dark |
|---|---|---|
| Cover (salu) | `#B3122E` | `#8E1028` |
| Page | `#F1F3F0` | `#150D0F` |
| Sheet | `#FFFFFF` | `#221619` |
| Ink | `#1D1416` | `#F5ECEC` |
| Marigold (progress, primary action on the cover) | `#F6B93B` | `#F6B93B` |
| Income | `#0B7A5E` | `#4CC9A0` |

Expenses are ink, not red: most rows are expenses, and red on every row would read as an alarm. Only income is coloured, and it also has a plus sign.

**Type:** Anek Bangla for both scripts. One family draws Bangla and Latin together, so switching language does not change the
app's voice. Amounts use weight 700–800 and tabular figures.

**Chart colours:** ten hues per theme, checked with a script for lightness band, chroma, colour-blind separation of neighbours and
contrast against the sheet colour. Category charts always carry names and percentages, so colour is never the only cue.

**Living cover:** the opening scene stays on, quietly, behind the numbers on the red covers. Land and water are only darker reds, so white text gains
contrast. The coin is the sun or the moon, a boat, rickshaw or kites pass behind the bars on Home, and a touch flips the coin. Nothing bright sits
behind an amount: the coin fades when a long amount comes near it, and stars keep to the right. The scene slows to a stop after 26 seconds to spare the battery.

**Motion:** springs for things the finger moves, 180–320 ms fades for things that appear. Numbers roll, stitches fill, the tab marker slides.
All of it is switched off when the system's reduced-motion setting is on.

## Navigation

Home · Activity · **＋** · Money (wallets and dues) · Insights. Settings opens from Home. Dues share a tab with wallets because both answer
"where is my money?", and it keeps the bar at four destinations plus the add button.

## Opening scene and guide (version 1.2)

**Opening scene.** The brief was an opening people like to see again. Guides on launch screens agree on two things: keep
it short, and never make people wait for it ([Android](https://developer.android.com/guide/topics/ui/splash-screen),
[UX Planet](https://uxplanet.org/splash-screen-design-best-practices-8148096e2fd5)). What makes one worth watching twice is
that it is not the same twice.

- The taka coin is tossed out of the logo and becomes the sun, or the moon at night, over a Bangladeshi river.
- The sky follows the real hour, and it rains from June to August.
- A nouka, a rickshaw or kites pass by in turn, so two openings in a row are never the same.
- It lasts about three seconds, one touch skips it, and it is off when the phone asks for less motion.

**Guide.** Nielsen Norman Group [warns](https://www.nngroup.com/articles/mobile-instructional-overlay/) that several hints in
a row are forgotten and make an app look harder than it is. So the guide went from eleven steps to three, and each one is
done rather than read: Poisha, a small coin, points at the real button and moves on when the user has used it. Everything
else is one short tip, shown once, the first time its screen is opened. Every popup can be closed.
