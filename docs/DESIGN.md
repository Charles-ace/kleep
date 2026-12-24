# Kleep design grammar — "Quiet Ledger"

Approved by the product owner before any UI was written (Dec 22, 2026).

## Idea

Calm on the surface, exact underneath. Kleep is downside cover for stablecoins, so the interface looks like a crisp paper ledger rather than a crypto dashboard. The **floor line** is the recurring visual motif: solid marker for spot, dashed marker for the floor.

## Palette

| Token | Hex | Role |
|---|---|---|
| Bone | `#F5F1E6` | Page canvas |
| Paper | `#FFFDF7` | Cards |
| Ink | `#0D1B17` | Text, borders, dark panels |
| Deep Pine | `#12352B` | Alternate dark section |
| **Kleep Chartreuse** | **`#D7FF3F`** | **Fresh accent: primary actions, live badges, one highlighted word** |
| Cover Green | `#1E9E6A` | Below floor / counts toward payout / paid |
| Held Red | `#E4473A` | At-or-above floor / rejected / cheat blocked |
| Muted | `#6F7B74` | Secondary text |
| Line | `#D6D2C4` | Dividers, rails |

Rules:

- Chartreuse is a signal, never a large background. Ink text on Chartreuse for contrast.
- Red and green never carry meaning alone: every dot has a label or accessible text.
- No gradients, no glassmorphism, no neon-dark "crypto" look, no mascots.

## Typography

- **Display:** Bricolage Grotesque — tight tracking, large, friendly.
- **Body / UI:** Instrument Sans.
- **Data:** JetBrains Mono for prices, floors, timestamps, policy IDs, contract errors.

## Layout and components

- Warm Bone canvas, max width 1240px, 24px gutters; thick 1.5px Ink borders; 18px card radius.
- "Policy ticket" cards with perforation/stamp feel and monospace data rows.
- Buttons are pill-shaped. Primary: Chartreuse fill, Ink text. Secondary: outlined Ink.
- Floor-line motif: horizontal rail, solid spot marker, dashed floor marker.
- Landing: asymmetric hero ("Sleep through the depeg."), live spot-vs-floor strip, three-step payout explainer, real-vs-stand-in labels, testnet disclaimer.
- App: live price/floor cards, **Try the payout** (ripe XLM demo, 10 ticks; hands the visitor the policy's throwaway testnet owner key so they send the claim and see the balance rise) and **Try to cheat** (healthy USDC, rejected), one-click demo wallet + demo cover purchase.
- Motion: 160–220ms ease-out, gentle live-dot pulse; respects `prefers-reduced-motion`.

## Labels (visible in the UI and README)

- Reflector prices — **REAL**
- Contract rules and payouts — **REAL testnet**
- Test dollar `KUSD` — **STAND-IN**
- Underwriter — **STAND-IN**
- XLM demo market — **DEMO**
- Fee rates — **PLACEHOLDER**
