"""YouTube script «How to Start Working in P2P Processing in 2027» (14.01): from sign-up on the ref page to the trader dashboard.
Facts from the live platform screenshots (10.12): sign-up in 3 steps (details → Telegram → email code, ~2 min); onboarding 12 modules,
EN/Hindi, video + key rules + short test (3–4 questions), modules unlock one by one, final test; then trader dashboard with a checklist:
deposit (minimum 2,000 USDT, TRC20/BEP20) → working dashboard → bank accounts verified → Forwarder connected → go online.
v2 (11.12): hook from the owner, no self-introduction (Arnold is named in a lower third), shortened to save Higgsfield credits.
The real cabinet is not shown in the video: the interface is redesigned before filming."""
import html
TITLE = "How to Start Working in P2P Processing in 2027"
F = [   # v3 (21.12), approved: hook on exchange-P2P pains, Arnold in a circle over the cabinet; see ONBOARDING_SCRIPT_FINAL.md
"On exchange P2P, you're on your own. Fake payment screenshots, disputes, and nobody to call when something goes wrong.",
"Here, you don't start alone. You get step-by-step training and a team on Telegram twenty-four seven. Let me show you the path.",
"Step one: create your account. Enter your email and name, set a password and accept the terms. It takes about two minutes.",
"Then connect your Telegram, so our team can reach you, and confirm your email with the code we send.",
"Now onboarding begins: twelve modules, each a short video on one part of the work, in English or Hindi.",
"You start with the basics: how the platform works, your dashboard and keeping your account secure. Under every video, you get the key rules in plain words.",
"After each video comes a short test, three or four questions. Pass it, and the next module unlocks. No skipping ahead.",
"After module twelve comes a final test. Pass it, and your trader dashboard opens.",
"There, a checklist shows what's left. First, your working deposit: minimum two thousand USDT, in TRC20 or BEP20. It's your working balance, and it sets how much volume you can take.",
"Then you verify your bank accounts, connect the SMS Forwarder and go online. That's when PayIn and PayOut requests start coming in.",
"Requests, your commission for every completed operation, and reports are all in one dashboard.",
"So by your first shift, you know the rules, the dashboard, and who to message if a payment looks wrong.",
"Link in the description. Sign up and start your first module today.",
]
GOAL = ("Снять страх «зарегистрируюсь — и останусь один»: пошагово показать путь нового трейдера в Ganesha Pay. "
        "Реф-окно: регистрация в 3 шага (данные → Telegram для связи с поддержкой → код на почту, около 2 минут) → онбординг: "
        "12 модулей (видео на EN/Hindi, ключевые правила, короткий тест на 3–4 вопроса, модули открываются по очереди) → финальный тест → "
        "кабинет трейдера с чек-листом: рабочий депозит от 2,000 USDT → верификация банковских аккаунтов → Forwarder → выход на линию. "
        "Привести зрителя к регистрации и первому модулю, вопросы — к менеджеру.")
VISUAL = ("Наш ведущий в кадре, субтитры внизу. Ведущий не представляется голосом: в начале плашка «Arnold · Manager · Ganesha Pay». "
          "Интерфейс реф-окна и кабинета показываем только в изменённом дизайне (реальный кабинет не светим перед конкурентами): "
          "шаги регистрации, список модулей, тест, чек-лист кабинета.")
def timings():
    t = 0.0; out = []
    for vo in F:
        d = len(vo.split()) / 2.5 + 0.6; out.append((t, t + d, vo)); t += d
    return out, t
mm = lambda x: f"{int(x//60)}:{int(x%60):02d}"
if __name__ == "__main__":
    blocks, t = timings()
    print(round(t), sum(len(x.split()) for x in F))
    for a, b, vo in blocks: print(f"{mm(a)}–{mm(b)}  {vo}")
