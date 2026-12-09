"""Advent calendar banners (3:4, 1080x1440): 4 for influencers, 4 safe ones for media buyers.
Builds banners.html (all mockups + the brief) and exports every banner to PNG with Playwright.
usage: python3 build.py <out dir>"""
import sys, os, base64, html, json
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
FONTS = "/tmp/claude-0/-home-user/7c5690c1-77ca-5715-b441-4cc8e349293a/scratchpad/fonts"
LOGO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/ganesha_pay_wordmark_noir.png")
b64 = lambda p: base64.b64encode(open(p, "rb").read()).decode()
FONT_CSS = f"""
@font-face{{font-family:Manrope;src:url(data:font/ttf;base64,{b64(FONTS + '/Manrope.ttf')}) format('truetype');font-weight:200 800}}
@font-face{{font-family:Cormorant;src:url(data:font/ttf;base64,{b64(FONTS + '/CormorantItalic.ttf')}) format('truetype');font-style:italic;font-weight:300 700}}
@font-face{{font-family:Cormorant;src:url(data:font/ttf;base64,{b64(FONTS + '/Cormorant.ttf')}) format('truetype');font-style:normal;font-weight:300 700}}"""
LOGO_URI = "data:image/png;base64," + b64(LOGO)
TG_URI = "data:image/png;base64," + b64(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tg_icon.png"))

PERSON_SVG = """<svg viewBox="0 0 100 120" class="sil"><circle cx="50" cy="32" r="20"/><path d="M10 118c0-26 18-44 40-44s40 18 40 44z"/></svg>"""

def doors(open_day=15, big=False):
    cells = []
    for d in range(15, 32):
        cls = "door open" if d == open_day else ("door last" if d == 31 else "door")
        inner = f"<span>{d}</span>" + ("<i class='gift'>🎁</i>" if d == open_day else "")
        cells.append(f"<div class='{cls}'>{inner}</div>")
    return f"<div class='doors{' big' if big else ''}'>{''.join(cells)}</div>"

def person(label, style):
    return f"<div class='person' style='{style}'>{PERSON_SVG}<div class='plabel'>ЗДЕСЬ ЧЕЛОВЕК<br><b>{html.escape(label)}</b></div></div>"

def phone():
    posts = "".join(f"<div class='post{' gold' if i == 1 else ''}'><b></b><i></i><i class='s'></i></div>" for i in range(3))
    return (f"<div class='phone'><div class='notch'></div><div class='chead'><img src='{LOGO_URI}'><span>channel</span></div>{posts}"
            "<div class='pgift'>🎁 New Year giveaway</div></div>")

B = []   # (id, group, hook_html, kicker, sub, cta, foot, extra_html)
# ---------- influencers: amounts allowed, all facts from the Advent deck ----------
B.append(dict(id="A1", group="infl", kicker="", event="Trader's New Year Advent Calendar",
  hook="<span class='num'>$200</span><br><em>prize pool</em>",
  sub="One task a day. 5 winners.", cta="Join the giveaway",
  foot="Top-1 $70 · Top-2 $40 · 3 × $30 drawn among players with 120+ points · paid in USDT · results Jan 4, 2027",
  extra=person("Парень 23–28 на спортивном байке, ночной город в огнях, в руке телефон с таблицей лидеров (без пачек денег)", "left:470px;top:540px;width:540px;height:460px")))
B.append(dict(id="A2", group="infl", kicker="", event="Trader's New Year Advent Calendar",
  hook="<em>Win up to</em><br><span class='num'>$70</span>",
  sub="Top the leaderboard.", cta="Join the giveaway",
  foot="Top-1 $70 · Top-2 $40 · 3 × $30 drawn among 120+ points · paid in USDT · results Jan 4, 2027",
  extra=person("Девушка 25–28, гламурное платье с глубоким вырезом, радуется, в руках веер купюр (≈ $70), гирлянды", "left:470px;top:520px;width:540px;height:480px")))
B.append(dict(id="A3", group="infl", kicker="", event="Trader's New Year Advent Calendar",
  hook="<em>17 tasks.</em><br><span class='num s'>$200</span><em style='font-size:92px'> prize pool*</em>",
  sub="A new P2P task every day.", cta="Start via link",
  foot="*$200 shared by 5 winners: Top-1 $70 · Top-2 $40 · 3 × $30 drawn among 120+ points · paid in USDT · results Jan 4, 2027 · full terms in the bot",
  extra=doors(15)))
B.append(dict(id="A4", group="infl", kicker="", event="Trader's New Year Advent Calendar",
  hook="<span class='num s'>₹18,500*</span><br><em>prize pool</em>",
  sub="Top-2 and 3 lucky players win.", cta="Join the giveaway",
  foot="*$200 total ≈ ₹18,500 (check the rate before publishing) · paid in USDT · 5 winners · results Jan 4, 2027",
  extra=person("Двое друзей 23–30 празднуют: один показывает на камеру, второй смотрит в телефон; тёплый вечерний свет, гирлянды", "left:440px;top:540px;width:570px;height:460px")))
# ---------- media buyers: no currency, no amounts, no win / earn / payout / money, no crypto ----------
B.append(dict(id="B1", group="mb", kicker="", event="Trader's New Year Advent Calendar",
  hook="<span class='num s' style='font-size:136px'>Experienced</span><br><em>in P2P?</em>",
  sub="17 days of P2P tasks start Dec 15.", cta="Join the channel",
  foot="",
  extra=person("Индиец 25–32 за компьютером, работает: монитор с абстрактным дашбордом, сосредоточен и уверен, вечер, свет от экрана", "left:430px;top:540px;width:580px;height:460px")))
B.append(dict(id="B2", group="mb", kicker="", event="",
  hook="<em>The Trader's</em><br><span class='num s'>New Year</span><br><em>Advent Calendar</em>",
  sub="17 P2P tasks · starts Dec 15.", cta="Join the channel",
  foot="",
  extra=doors(15)))
B.append(dict(id="B3", group="mb", kicker="", event="Trader's New Year Advent Calendar",
  hook="<span class='num'>$200</span><br><em>prize pool</em>",
  sub="Top 5 traders win. Dec 15–31.", cta="Join the channel",
  foot="Top-1 $70 · Top-2 $40 · 3 × $30 drawn among 120+ points · paid in USDT · results Jan 4, 2027",
  extra=person("Парень 23–28 на спортивном байке днём, смотрит в телефон с таблицей лидеров (без денег, без логотипов брендов)", "left:470px;top:560px;width:540px;height:440px")))
B.append(dict(id="B4", group="mb", kicker="", event="Trader's New Year Advent Calendar",
  hook="<em>Don't miss the</em><br><span class='num s'>$200</span><em style='font-size:92px'> prize pool</em>",
  sub="A new task every day in our Telegram.", cta="Join the channel",
  foot="5 winners: Top-1 $70 · Top-2 $40 · 3 × $30 drawn among 120+ points · paid in USDT · results Jan 4, 2027",
  extra=person("Парень 22–28 ночью смотрит в телефон, лицо подсвечено экраном, вокруг тёплые огни", "left:560px;top:540px;width:450px;height:460px")))

# ---------- the Telegram channel as the P2P community: 2 for influencers, 2 for media buyers ----------
B.append(dict(id="A5", group="infl", kicker="", event="Trader's New Year Advent Calendar", tg=True,
  hook="<span class='num'>$200</span><br><em style='font-size:88px'>from the P2P community</em>",
  sub="Tasks, prizes and P2P tips in one channel.", cta="Join the Telegram channel",
  foot="5 winners: Top-1 $70 · Top-2 $40 · 3 × $30 drawn among 120+ points · paid in USDT · results Jan 4, 2027",
  extra=person("Парень 23–28 показывает экран телефона в камеру (лента Telegram-канала), улыбается, новогодние огни на фоне", "left:470px;top:560px;width:540px;height:440px")))
B.append(dict(id="A6", group="infl", kicker="", event="Trader's New Year Advent Calendar", tg=True,
  hook="<em>Join the</em><br><span class='num s' style='font-size:118px'>P2P community</span>",
  sub="We're giving away $200 this New Year.", cta="Join the Telegram channel",
  foot="5 winners: Top-1 $70 · Top-2 $40 · 3 × $30 drawn among 120+ points · paid in USDT · results Jan 4, 2027",
  extra=person("Компания 3–4 молодых индийских трейдеров (парни и девушка) смеются вместе с телефонами и ноутбуком, праздничные огни", "left:400px;top:540px;width:610px;height:460px")))
B.append(dict(id="B5", group="mb", kicker="", event="Trader's New Year Advent Calendar", tg=True,
  hook="<em>P2P community</em><br><span class='num s' style='font-size:122px'>$200 giveaway</span>",
  sub="A new task every day in our channel.", cta="Join the Telegram channel",
  foot="5 winners: Top-1 $70 · Top-2 $40 · 3 × $30 drawn among 120+ points · paid in USDT · results Jan 4, 2027",
  extra=person("Двое трейдеров (парень и девушка) 23–28 за столиком в кафе, смотрят в телефон и обсуждают, тёплый вечерний свет", "left:470px;top:540px;width:540px;height:460px")))
B.append(dict(id="B6", group="mb", kicker="", event="Trader's New Year Advent Calendar", tg=True,
  hook="<em>Your P2P</em><br><span class='num s'>community</span>",
  sub="$200 New Year giveaway inside.", cta="Join the Telegram channel",
  foot="5 winners: Top-1 $70 · Top-2 $40 · 3 × $30 drawn among 120+ points · paid in USDT · results Jan 4, 2027",
  extra=phone()))

CSS = FONT_CSS + """
*{box-sizing:border-box;margin:0}
body{background:#050605;color:#E6D6A8;font-family:Manrope,sans-serif;padding:40px}
.banner{width:1080px;height:1440px;position:relative;overflow:hidden;color:#F4EFE2;font-family:Manrope;
 background:radial-gradient(900px 760px at 72% 46%,rgba(15,61,46,.9),transparent 70%),radial-gradient(700px 480px at 0% 100%,rgba(207,165,74,.13),transparent 70%),#0A0B0A}
.banner:before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(207,165,74,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(207,165,74,.045) 1px,transparent 1px);background-size:60px 60px;-webkit-mask:radial-gradient(800px 700px at 60% 45%,#000,transparent 75%)}
.frame{position:absolute;inset:26px;border:1.5px solid rgba(207,165,74,.38);border-radius:38px;pointer-events:none}
.glowline{position:absolute;left:180px;right:180px;bottom:26px;height:3px;background:linear-gradient(90deg,transparent,#E2C27A,transparent);box-shadow:0 0 24px 6px rgba(226,194,122,.45)}
.logo{position:absolute;top:70px;left:50%;transform:translateX(-50%);height:56px}
.kicker{position:absolute;top:170px;left:78px;padding:12px 26px;border:1.5px solid rgba(207,165,74,.7);border-radius:999px;font-weight:700;font-size:25px;letter-spacing:.16em;color:#CFA54A;background:rgba(10,11,10,.55)}
.hook{position:absolute;top:190px;left:72px;right:60px;line-height:.92;z-index:3}
.hook .num{font-weight:800;font-size:200px;letter-spacing:-.03em;background:linear-gradient(180deg,#F6E7BF 0%,#E2C27A 45%,#B98A32 100%);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 6px 30px rgba(0,0,0,.6))}
.hook .num.s{font-size:150px}
.hook em{font-family:Cormorant;font-style:italic;font-weight:600;font-size:118px;color:#E6D6A8;letter-spacing:-.01em;font-feature-settings:"lnum" 1}
.event{position:absolute;top:158px;left:78px;display:flex;align-items:center;gap:18px;font-family:Cormorant;font-style:italic;font-weight:600;font-size:50px;color:#E2C27A;letter-spacing:.01em;z-index:3}
.event i{display:block;width:46px;height:2px;background:linear-gradient(90deg,transparent,#CFA54A)}
.event i:last-child{background:linear-gradient(90deg,#CFA54A,transparent)}
.hook.ev{top:228px}
.sub{position:absolute;left:78px;bottom:300px;font-size:40px;font-weight:600;line-height:1.25;color:#F4EFE2;z-index:3;text-shadow:0 2px 18px rgba(0,0,0,.8)}
.cta{position:absolute;left:78px;bottom:170px;padding:26px 44px;border-radius:999px;background:linear-gradient(180deg,#E8CB86,#CFA54A);color:#0A0B0A;font-weight:800;font-size:38px;z-index:3;box-shadow:0 10px 40px rgba(207,165,74,.35)}
.cta:after{content:" ↓";}
.cta.tg{padding-left:96px}
.cta.tg:before{content:"";position:absolute;left:30px;top:50%;width:52px;height:52px;margin-top:-26px;background:url(""" + TG_URI + """) center/contain no-repeat}
.foot{position:absolute;left:78px;right:78px;bottom:78px;font-size:21px;line-height:1.35;color:rgba(244,239,226,.55);z-index:3}
.person{position:absolute;border:3px dashed rgba(226,194,122,.85);border-radius:40px;background:rgba(207,165,74,.06);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;z-index:1}
.person .sil{width:34%;fill:rgba(226,194,122,.28)}
.plabel{font-size:24px;line-height:1.3;text-align:center;color:#E2C27A;padding:0 34px}
.plabel b{display:block;margin-top:6px;color:#F4EFE2;font-weight:600}
.doors{position:absolute;right:70px;top:600px;width:600px;display:grid;grid-template-columns:repeat(6,1fr);gap:14px;z-index:1}
.doors.big{width:640px;top:590px}
.door{aspect-ratio:1/1.15;border-radius:16px;border:1.5px solid rgba(207,165,74,.55);background:linear-gradient(180deg,rgba(15,61,46,.75),rgba(10,11,10,.85));display:flex;align-items:center;justify-content:center;position:relative}
.door span{font-family:Cormorant;font-style:italic;font-weight:600;font-size:46px;color:#E6D6A8}
.door.open{background:linear-gradient(180deg,#E8CB86,#B98A32);border-color:#F6E7BF;box-shadow:0 0 40px 8px rgba(226,194,122,.45);transform:scale(1.12);z-index:2}
.door.open span{color:#0A0B0A}
.door.last{border-color:#E2C27A}
.gift{position:absolute;top:-22px;right:-14px;font-style:normal;font-size:38px}
.streak{position:absolute;left:78px;top:640px;display:flex;flex-direction:column;gap:18px;z-index:2}
.streak div{padding:16px 30px;border-radius:999px;border:1.5px solid rgba(207,165,74,.7);background:rgba(10,11,10,.6);font-weight:800;font-size:34px;color:#E6D6A8}
.streak div:before{content:"🔥 ";}
.streak .hot{background:linear-gradient(180deg,#E8CB86,#CFA54A);color:#0A0B0A}
.phone{position:absolute;right:90px;top:520px;width:390px;height:530px;border-radius:52px;border:3px solid rgba(226,194,122,.8);background:linear-gradient(180deg,#111612,#0A0B0A);box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 60px rgba(207,165,74,.18);padding:58px 26px 26px;z-index:1;overflow:hidden}
.phone .notch{position:absolute;top:16px;left:50%;width:120px;height:26px;margin-left:-60px;border-radius:20px;background:#000}
.phone .chead{display:flex;align-items:center;gap:12px;padding-bottom:16px;border-bottom:1px solid rgba(207,165,74,.25);margin-bottom:16px}
.phone .chead img{height:30px}.phone .chead span{font-size:22px;color:rgba(230,214,168,.7);font-weight:600}
.phone .post{border-radius:18px;background:rgba(15,61,46,.55);border:1px solid rgba(207,165,74,.25);padding:16px;margin-bottom:14px}
.phone .post b{display:block;height:64px;border-radius:10px;background:linear-gradient(135deg,rgba(207,165,74,.25),rgba(15,61,46,.6));margin-bottom:12px}
.phone .post i{display:block;height:10px;border-radius:6px;background:rgba(244,239,226,.35);margin-bottom:8px}.phone .post i.s{width:60%}
.phone .post.gold{background:linear-gradient(180deg,rgba(232,203,134,.25),rgba(15,61,46,.6));border-color:rgba(232,203,134,.7)}
.phone .pgift{position:absolute;left:26px;right:26px;bottom:26px;border-radius:999px;background:linear-gradient(180deg,#E8CB86,#CFA54A);color:#0A0B0A;font-weight:800;font-size:24px;text-align:center;padding:14px 0}
/* page */
h1{font-family:Cormorant;font-style:italic;font-weight:600;font-size:54px;color:#CFA54A;margin:0 0 6px}
h2{font-family:Cormorant;font-style:italic;font-weight:600;font-size:40px;color:#CFA54A;margin:46px 0 8px}
.lead{max-width:1100px;font-size:17px;line-height:1.55;color:#cfc6b0}
.grid{display:flex;flex-wrap:wrap;gap:28px;margin-top:18px}
.cell{width:432px}
.scale{width:432px;height:576px;overflow:hidden;border-radius:16px}
.scale .banner{transform:scale(.4);transform-origin:0 0}
.tag{display:inline-block;margin:10px 0 4px;font-weight:800;color:#0A0B0A;background:#CFA54A;border-radius:6px;padding:2px 10px;font-size:14px}
.spec{font-size:14px;line-height:1.5;color:#d9d0ba}
.spec b{color:#F4EFE2}
.brief{max-width:1100px;font-size:16px;line-height:1.6;color:#d9d0ba}
.brief li{margin:4px 0}
.brief code{color:#E2C27A}
"""

def banner_html(b):
    return (f"<div class='banner {b['group']}' id='{b['id']}'><div class='frame'></div><div class='glowline'></div>"
            f"<img class='logo' src='{LOGO_URI}'>" + (f"<div class='kicker'>{b['kicker']}</div>" if b['kicker'] else '') + (f"<div class='event'><i></i>{b['event']}<i></i></div>" if b.get('event') else '') + f"<div class='hook{' ev' if b.get('event') else ''}'>{b['hook']}</div>"
            f"{b['extra']}<div class='sub'>{b['sub']}</div><div class='cta{' tg' if b.get('tg') else ''}'>{b['cta']}</div>" + (f"<div class='foot'>{b['foot']}</div>" if b['foot'] else '') + "</div>")

SPEC = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "spec.json")))
def cell(b):
    s = SPEC[b["id"]]
    return (f"<div class='cell'><div class='scale'>{banner_html(b)}</div><div class='tag'>{b['id']} · {s['name']}</div>"
            f"<div class='spec'>{s['html']}</div></div>")

BRIEF = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "brief.html")).read()
page = (f"<!doctype html><html lang='ru'><head><meta charset='utf-8'><title>Ganesha Pay · Advent banners</title><style>{CSS}</style></head><body>"
        f"<h1>Ganesha Pay · Адвент-календарь · 8 баннеров 3:4</h1><div class='lead'>Макеты 1080×1440. Пунктирные рамки — места для людей (фото или генерация). "
        f"Тексты баннеров — финальные (английский), факты сверены с презентацией адвента. Ниже — ТЗ для дизайнера.</div>"
        f"<h2>Для инфлюенсеров (A1–A4)</h2><div class='grid'>{''.join(cell(b) for b in B if b['group']=='infl')}</div>"
        f"<h2>Для медиабайеров (B1–B4) — безопасные формулировки</h2><div class='grid'>{''.join(cell(b) for b in B if b['group']=='mb')}</div>"
        f"{BRIEF}</body></html>")
open(f"{OUT}/advent_banners.html", "w").write(page)
# single-banner pages for PNG export
for b in B:
    open(f"{OUT}/_{b['id']}.html", "w").write(f"<!doctype html><html><head><meta charset='utf-8'><style>{CSS} body{{padding:0;background:#000}}</style></head><body>{banner_html(b)}</body></html>")
print("ok", len(B))
