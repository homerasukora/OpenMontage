"""Ganesha Pay News #1 (16.12.2026, 13:30 IST). Host: Siya (digital avatar), voice: ElevenLabs Asha.
Segments: cam_a / cam_b = Siya on camera (Wan 3.0 lip-sync, 1080p); vo = voice over photos/video/graphics.
Sources: PIB 15.12 (India-US interim BTA), US Embassy 15.12, Business Standard / Reuters 15.12 (rupee 91.99-92.00),
PTI/ET 13.12 (record low 96.83 in May 2026), L&T NSE filing 14.12 (Nvidia 14.04%, ₹218.6 cr), The Hindu 14.12 (Pichai-Modi, $15 bn Vizag),
TOI / ET 15-16.12 (₹12 crore fake gold trading site, Rajasthan Police SOG, 7 arrests), TOI 15.12 (1930 helpline)."""
SEG = [
 ("vo",    "India and the US just struck a trade deal. And the rupee is already reacting."),
 ("cam_a", "Hi, I'm Siya, and this is Ganesha Pay News. Four stories from India's money and tech world, in two minutes. Let's go."),
 ("vo",    "Story one. On Monday, at the G-twenty summit in Miami, India and the United States announced an interim trade deal."),
 ("vo",    "Indian exports like textiles, gems and jewellery, leather, toys and seafood get lower US tariffs. The goal: five hundred billion dollars of trade a year by twenty thirty."),
 ("cam_b", "What it means for you: more orders for Indian factories, and more jobs in these sectors. The deal still needs final signatures before it takes effect."),
 ("vo",    "Story two. On Tuesday, the rupee closed below ninety-two per dollar, its strongest level since March. In May, it had fallen to nearly ninety-seven."),
 ("vo",    "Behind the move: the trade deal, foreign money coming back into Indian stocks, and cheaper oil."),
 ("cam_a", "Simple version: a stronger rupee can make imports like fuel and phones a little cheaper. But if your family sends you dollars from abroad, each dollar now brings slightly fewer rupees."),
 ("cam_b", "Story three: the world's biggest tech companies are betting on India's AI."),
 ("vo",    "Nvidia, the company behind the chips that power AI, has bought a fourteen percent stake in L and T's AI computing unit, for about two hundred and eighteen crore rupees."),
 ("vo",    "And in Miami, Google's Sundar Pichai met Prime Minister Modi to discuss Google's fifteen-billion-dollar AI hub in Visakhapatnam."),
 ("cam_a", "For India, that means more data centres, more tech jobs, and AI that works in Indian languages."),
 ("cam_b", "Story four is a warning. An investor lost twelve crore rupees to a fake gold trading website."),
 ("vo",    "It started with a WhatsApp link. The site showed a balance of over nine crore rupees, full of fake profits. When he tried to withdraw, they demanded income tax and fees first. He paid, and never got his money back."),
 ("vo",    "This week, Rajasthan Police arrested a company director from Vadodara whose firm's account allegedly received the money. Seven people have been arrested so far."),
 ("cam_a", "Remember: if an app asks you to pay before you can withdraw, it's a scam. Call one-nine-three-zero, the cyber crime helpline, within the first hour."),
 ("cam_b", "That's it for today. Which story surprised you most? Tell me in the comments, and join our Telegram channel. The link is in the description. See you next time!"),
]
if __name__ == "__main__":
    text = "\n\n".join(t for _, t in SEG)
    print(len(text), "chars,", len(text.split()), "words,", round(len(text.split()) / 2.5), "s approx")
    cam = sum(len(t.split()) for k, t in SEG if k != "vo"); print("on camera ~", round(cam / 2.5), "s")
    open("/tmp/claude-0/s/164325057938/scratchpad/digest/vo_text.txt", "w").write(text)
