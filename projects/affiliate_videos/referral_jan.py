import html
F = [
"You already know people who do P2P. Friends from your city, members of your Telegram groups. Right now, that network pays you nothing.",
"Or it pays you once: a small referral bonus, on terms that change whenever the program wants. Let's fix that.",
"I'm Arnold from Ganesha Pay. Our referral program lets you build your own team of traders and earn from its work for as long as it stays active.",
"Here's how it works. You invite traders from your network. They get your link, sign up with their email and start onboarding.",
"Twelve video modules in Ganesha Pay Academy, a test after each one, and a final exam. Only then do they get access to the working dashboard.",
"So you're not sending your people somewhere unknown. They come in trained, and our support is with them twenty-four seven.",
"That matters, because when you bring someone in, your name is on the line. Your people trust you, so the process has to be clear from day one.",
"Your traders earn their own commission on every completed operation: three percent on PayIn and one percent on PayOut.",
"And you earn a referral commission of up to five percent. Your exact rate depends on your format, and your manager confirms it before you start.",
"You keep earning for as long as your traders stay active on the platform, month after month.",
"The bigger and more active your team, the higher your income. What you control is who you bring in and how well they work.",
"You don't need an ad budget. You can grow through personal contacts and local communities. To scale faster, you can also work with media buyers.",
"In your dashboard, you see every trader in your team, their activity and your income.",
"It's your team. When people ask what you've built, you can show them.",
"If people already come to you for advice on P2P, it's time they joined your team.",
"Link in the description. Talk to our manager, ask about your referral commission, and start building your team today.",
]
if __name__ == "__main__":
    t = 0.0; mm = lambda x: f"{int(x//60)}:{int(x%60):02d}"; blocks = []
    for vo in F:
        d = len(vo.split())/2.5 + 0.6; a, b = t, t+d; t = b
        blocks.append(f"<p><b>{mm(a)}–{mm(b)}</b></p><p>{html.escape(vo)}</p><p></p>")
    doc = f"""<html><head><meta charset="utf-8"></head><body>
<h1>Turn Your P2P Network Into Your Own Team</h1><p></p>
<p><b>ЦЕЛЬ ВИДЕО</b></p>
<p>Показать людям с сетью контактов в P2P (друзья, Telegram- и WhatsApp-группы), что их сеть может стать собственной командой трейдеров: Ganesha Pay обучает приглашённых через Academy и сопровождает их, а рефовод получает реферальную комиссию до 5% (точную ставку подтверждает менеджер), пока его трейдеры активны. Закрыть страх подвести своих людей и недоверие к разовым реферальным бонусам. Привести зрителя к разговору с менеджером.</p><p></p>
<p><b>Визуал:</b> наш ведущий в кадре, субтитры внизу, возможно добавление визуальных элементов и фрагментов дашборда</p><p></p>
<p><b>ПЛАНОВАЯ ДЛИТЕЛЬНОСТЬ</b></p><p>{round(t)} секунд</p><p></p>
<p><b>СЦЕНАРИЙ</b></p><p></p>
{''.join(blocks)}
</body></html>"""
    open("/tmp/claude-0/-home-user/7c5690c1-77ca-5715-b441-4cc8e349293a/scratchpad/referral_jan.html", "w").write(doc)
    print(round(t), sum(len(x.split()) for x in F))
