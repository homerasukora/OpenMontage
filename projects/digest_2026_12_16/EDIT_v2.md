# Ganesha Pay News #1 — v2 edit (16.12.2026)

Changes after review:
- News 4 (fake gold-trading app, "pay before you can withdraw") removed: it can be read against our own deposit flow.
- No numbered "stories": "Story one/two/three" cut from the voice; items change with a headline strap and a logo wipe,
  as Indian TV news does. New intro and outro recorded (ElevenLabs Asha) and re-generated in Wan 3.0 (1080p):
  - Intro (cam A): "Hi, I'm Siya, and this is Ganesha Pay News. Here's today's top news from India's money and tech world."
  - Outro (cam B): "That's it for today. What surprised you the most? Tell me in the comments, and join our Telegram channel.
    The link is in the description. See you next time!"
- Music removed (the owner adds his own). Voice, banner audio and light transition SFX only.
- Top: logo bug only. Bottom: CTA ticker "ONLINE WORK — Want to earn online? Become a P2P trader with Ganesha Pay.
  Link in the description / Looking for online work? Start with Ganesha Pay. Link in the description".
- Headline straps: TRADE / MARKETS / TECH.
- 3D graphics (three.js, see tools/digest/three): map + arc, sector containers, $500 BN, factory, coin stacks,
  three causes, AI chip, ownership donut, Visakhapatnam pin. Studio TV on camera A shows the visuals (intro, rupee, India AI).
- Two ad breaks (the video freezes while the banner plays): talking banner (laptop, mother) at 0:34;
  "phone → laptop, proud mother" banner at 1:41 (last 40 s).

Timeline (s): cold 0–5.5 · sting 5.5–7.7 · intro 7.7–15.2 · trade deal 15.2–34.3 · AD 1 34.3–42.2 · what it means 42.2–51.4 ·
rupee 51.4–77.9 · AI 77.9–100.8 · AD 2 100.8–107.6 · for India 107.6–114.0 · outro 114.0–122.7 · end 122.7–126.9.

Facts on screen: interim trade deal (PIB, U.S. Embassy, 15.12); rupee 91.99 close 15.12, strongest since March, May record
low 96.83 (Reuters/BS, PTI); $100 = ₹9,683 (May) / ₹9,199 (now) at market rate; NVIDIA 14.04% of LTN Compute for ₹218.60 crore
(L&T filing, 14.12: 2,186 shares × ₹10,00,000); Google $15 bn AI hub in Visakhapatnam, Pichai–Modi meeting (TOI, ET).

## v3 fixes
- Telegram card: the "LINK IN THE DESCRIPTION" pill is composited at native size (was stretched).
- Outro: 3D comment bubbles (gold + emerald, typing dots, small hearts) next to "Tell me in the comments".
- Ad break 1: talking banner rendered with a plain laptop lid (LID_LOGO=none), no logo on the lid.
- Trade scene: each sector flies as its own 3D model, popping over India on its word in the voice:
  textile roll, gem + gold ring, leather handbag, ABC toy blocks, fish.
- Cold open, "the rupee is already reacting": 3D mini chart over the rupee notes, 1 US dollar in rupees,
  May ₹96.83 → today ₹91.99, "Rupee stronger".
