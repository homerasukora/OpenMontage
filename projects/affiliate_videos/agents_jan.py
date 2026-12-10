import html
F = [
("Every week, someone in your network asks you how to earn with P2P. What if every person you bring in became part of your own team?",
 "Ведущий крупно, лёгкая улыбка. B-roll: телефон, в Telegram-чате всплывают вопросы «How do I start P2P?».", "Your network → your team"),
("I'm Arnold from Ganesha Pay. In two minutes, I'll show you how our agent program works and what you get for building a team.",
 "Ведущий в студии Ganesha Pay: тёмный фон, изумрудное свечение, золотая контровая подсветка. Внизу плашка с именем.", "Arnold · Manager, Ganesha Pay"),
("First, what we do. Ganesha Pay is a P2P processing platform in India. More than five years on the market, over three thousand traders.",
 "Графика: логотип Ganesha Pay, цифры появляются по одной.", "5+ years · 3,000+ traders"),
("Traders process merchant payments through their own business bank accounts and earn a commission on every completed operation.",
 "Анимация: мерчант → трейдер (бизнес-счёт, UPI) → подтверждение. В дашборде растёт строка Commission.", "Commission on every operation"),
("As an agent, your job is to find these traders. Friends, colleagues, people from your Telegram and WhatsApp groups, your own audience.",
 "B-roll: индийские парни общаются в кафе, WhatsApp-группа города, телефон с подписчиками канала.", "You find traders"),
("You share your link. They sign up with their email and go through onboarding in Ganesha Pay Academy.",
 "Анимация пути: ссылка → вход по email → экран онбординга.", "Link → Email → Academy"),
("Twelve video modules, tests after each one and a final exam. Only after that do they get access to the working dashboard.",
 "Экран Academy: 12 модулей с видео, галочки Passed, финальный тест, затем открывается кабинет.", "12 modules · tests · final exam"),
("You don't have to teach anyone from scratch. Training, onboarding and twenty-four seven support are on our side.",
 "Оператор поддержки в гарнитуре отвечает в чате; ведущий кивает.", "Training · Onboarding · Support 24/7"),
("Now the main question: what do you earn? Agent commission goes up to five percent.",
 "Ведущий наклоняется к камере. Золотая вспышка, крупная цифра.", "Agent commission: up to 5%*"),
("Your exact rate depends on your format and the size of your team. Your manager will confirm it before you start.",
 "Ведущий; цифра остаётся на экране, под ней сноска.", "*Confirm your rate with the manager"),
("And you keep earning for as long as your traders stay active on the platform, month after month.",
 "Таймлайн по месяцам: команда остаётся активной, отметки начислений по месяцам.", "For as long as your traders are active"),
("The more active traders in your team, the higher your income. It grows with their activity and turnover.",
 "Инфографика: иконки трейдеров добавляются одна за другой, растёт столбик активности (без сумм).", "More active traders → higher income"),
("In your agent dashboard, you see every trader, their activity and your income. Everything in one place.",
 "Мокап Agent Room: список трейдеров, статусы активности, блок дохода (без реальных данных и сумм).", "Agent dashboard"),
("Your people trust you. That's why we keep the process simple and transparent, from the first link to the first operation.",
 "Ведущий, тепло и серьёзно. B-roll: рукопожатие двух трейдеров в небольшом офисе.", "Simple · Transparent"),
("So if people already come to you for advice on P2P, it's time to turn that into your own team.",
 "Ведущий; за ним на экране вырастает схема команды вокруг одной иконки.", "Build your own team"),
("Link in the description. Message our manager, ask about your agent commission, and start building your team today.",
 "Ведущий, финальная фраза в камеру. Внизу золотая кнопка.", "Link in the description"),
]
t = 0.0; rows = []
mm = lambda x: f"{int(x//60)}:{int(x%60):02d}"
for i, (vo, vis, pl) in enumerate(F, 1):
    d = len(vo.split())/2.5 + 0.6; a, b = t, t+d; t = b
    rows.append(f"<tr><td>{i}</td><td>{mm(a)}–{mm(b)}</td><td>{html.escape(vo)}</td><td>{html.escape(vis)}</td><td>{html.escape(pl)}</td></tr>")
words = sum(len(f[0].split()) for f in F)
doc = f"""<html><head><meta charset="utf-8"></head><body>
<h1>Сценарий для YouTube-видео, январь</h1>
<h2>Ganesha Pay · Agent Program (индийские агенты)</h2>
<p><b>Название (вариант):</b> Build Your Own P2P Team With Ganesha Pay | Agent Program</p>
<p><b>Хронометраж:</b> ≈ {mm(t)} ({words} слов, ~2,5 слова/с + паузы). <b>Язык:</b> английский. <b>Гео:</b> Индия.</p>
<p><b>Ведущий:</b> Arnold (Manager, Ganesha Pay) или один и тот же AI-ведущий во всём ролике.</p>
<p><b>Структура:</b> хук (1–2) → кто мы и как работает платформа (3–4) → роль агента и онбординг (5–8) → комиссия и доход (9–13) → доверие (14–15) → один CTA (16).</p>
<p><b>Кто смотрит:</b> люди с сетью контактов в P2P (Telegram- и WhatsApp-группы, друзья, своя аудитория), которые хотят собрать свою команду. Им важен статус организатора; главный страх — подвести своих людей.</p>
<p><b>CTA:</b> Link in the description → написать менеджеру и уточнить агентскую комиссию.</p>
<table border="1" cellpadding="6" style="border-collapse:collapse">
<tr><th>№</th><th>Время</th><th>Текст ведущего (EN)</th><th>Визуал для Higgsfield</th><th>Плашка на экране</th></tr>
{''.join(rows)}
</table>
<p><b>Сноска на экране (фр. 9–10):</b> *Agent commission up to 5%. Your exact rate depends on your format — confirm it with the manager.</p>
<h3>Перед генерацией проверить</h3>
<ul>
<li>«Up to 5% agent commission» — формулировка по вашему указанию. В условиях для команд 5% — это общая ставка, из которой 4% получает трейдер. Если у индийских агентов так же, фраза может читаться как «агент получает 5%». Сверьте с условиями программы для индийских агентов.</li>
<li>«You keep earning for as long as your traders stay active» — так написано в условиях для команд (Lifetime RevShare). Подтвердите, что для индийских агентов это так же.</li>
<li>«5+ years», «3,000+ traders» — внутренние данные проекта, подтвердить актуальность.</li>
<li>iGaming / казино / беттинг не упоминаем, везде merchant payments.</li>
<li>Суммы дохода в ролике не называем: условий для индийских агентов с расчётами у нас нет.</li>
</ul>
</body></html>"""
open("/tmp/claude-0/-home-user/7c5690c1-77ca-5715-b441-4cc8e349293a/scratchpad/agents_jan.html","w").write(doc)
print(mm(t), words)
