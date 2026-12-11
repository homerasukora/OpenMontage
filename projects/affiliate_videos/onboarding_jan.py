"""YouTube script «Onboarding» (14.01): from sign-up on the ref page to the trader dashboard.
Facts from the live platform screenshots (10.12): sign-up in 3 steps (details → Telegram → email code, ~2 min); onboarding 12 modules,
EN/Hindi, video + key rules + short test (3–4 questions), modules unlock one by one, final test; then trader dashboard with a checklist:
deposit (minimum 2,000 USDT, TRC20/BEP20) → working dashboard → bank accounts verified → Forwarder connected → go online.
The real cabinet is not shown in the video: the interface is redesigned before filming."""
import html
F = [
"You clicked the link. Now what? On most platforms, you land in a dashboard and figure it out alone. Here's what happens with us.",
"I'm Arnold from Ganesha Pay. Let me walk you through every step, from sign-up to your first working shift.",
"Step one: create your account. Enter your email and full name, set a password and accept the terms. It takes about two minutes.",
"Next, connect your Telegram. That way our team stays in touch with you and can help the moment you need it.",
"Then confirm your email with the code we send you. Your account is ready, and onboarding begins.",
"Onboarding is twelve modules. Each one is a short video about one part of the work, in English or Hindi.",
"The first modules cover the basics: how the work cycle runs, how the dashboard works and how to add your bank accounts.",
"Under every video, you get the key rules in plain words. For example, why the SMS Forwarder must stay on during your whole shift.",
"When you're ready, take the module test. Three or four questions on what you just watched. Pass it, and the next module unlocks.",
"After the twelfth module, there's a final test on everything you've learned. Then you move to your trader dashboard.",
"Your dashboard shows a clear checklist of what's left before you go live, step by step.",
"First, your working deposit. The minimum is two thousand USDT, in TRC20 or BEP20. Once it's in, your dashboard unlocks.",
"Then you verify your bank accounts, connect the Forwarder and go online. That's when PayIn and PayOut requests start coming in.",
"Your payins, payouts, earnings and reports are all in one place. And our support is there twenty-four seven.",
"So by your first shift, you know the rules, you know the dashboard, and you know who to message if something goes wrong.",
"Link in the description. Sign up, start your first module today, and message our manager if you have any questions.",
]
GOAL = ("Снять страх «зарегистрируюсь — и останусь один»: пошагово показать путь нового трейдера в Ganesha Pay. "
        "Реф-окно: регистрация в 3 шага (данные → Telegram для связи с поддержкой → код на почту, около 2 минут) → онбординг: "
        "12 модулей (видео на EN/Hindi, ключевые правила, короткий тест на 3–4 вопроса, модули открываются по очереди) → финальный тест → "
        "кабинет трейдера с чек-листом: рабочий депозит от 2,000 USDT → верификация банковских аккаунтов → Forwarder → выход на линию. "
        "Привести зрителя к регистрации и первому модулю, вопросы — к менеджеру.")
VISUAL = ("Наш ведущий в кадре, субтитры внизу. Интерфейс реф-окна и кабинета показываем только в изменённом дизайне "
          "(реальный кабинет не светим перед конкурентами): шаги регистрации, список модулей, тест, чек-лист кабинета.")
if __name__ == "__main__":
    t = 0.0; mm = lambda x: f"{int(x//60)}:{int(x%60):02d}"; blocks = []
    for vo in F:
        d = len(vo.split()) / 2.5 + 0.6; a, b = t, t + d; t = b
        blocks.append(f"<p><b>{mm(a)}–{mm(b)}</b></p><p>{html.escape(vo)}</p><p></p>")
    doc = f"""<html><head><meta charset="utf-8"></head><body>
<h1>From Sign-Up to Your First Shift: How Onboarding Works at Ganesha Pay</h1><p></p>
<p><b>ЦЕЛЬ ВИДЕО</b></p><p>{html.escape(GOAL)}</p><p></p>
<p><b>Визуал:</b> {html.escape(VISUAL)}</p><p></p>
<p><b>ПЛАНОВАЯ ДЛИТЕЛЬНОСТЬ</b></p><p>{round(t)} секунд</p><p></p>
<p><b>СЦЕНАРИЙ</b></p><p></p>
{''.join(blocks)}
</body></html>"""
    open("/tmp/claude-0/-home-user/7c5690c1-77ca-5715-b441-4cc8e349293a/scratchpad/onboarding_jan.html", "w").write(doc)
    print(round(t), sum(len(x.split()) for x in F))
