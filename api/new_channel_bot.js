export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(200).send('Unicorn Exclusive LK Bot is running!');

    const BOT_TOKEN = "9170458944:AAHESJMIFRtoPBjjnh353S30KVwjNoi5h44";
    const CHANNEL_ID = "-1005705633682"; // Unicorn Exclusive LK Channel ID
    const ADMIN_USER_ID = 5411921025;
    const BASE_URL = "https://unlockcontent.vercel.app";
    const DEFAULT_BANNER = "https://raw.githubusercontent.com/OPYasiru/unlock_content/145908a4c74dc660d851cb68a80cbaeb67df20b4/image.jpg";

    const CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
    const SHIFT = 27;
 
    function scramble(str) {
        return str.split('').map(c => {
            let idx = CHARS.indexOf(c);
            if (idx === -1) return c;
            return CHARS[(idx + SHIFT) % CHARS.length];
        }).join('');
    }

    async function sendMsg(chatId, text) {
        try {
            await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id: chatId, text: text, parse_mode: 'HTML' })
            });
        } catch (e) {
            console.error("sendMsg error:", e);
        }
    }

    try {
        const body = req.body;
        if (!body) return res.status(200).json({ ok: true });

        if (body.message) {
            const msg = body.message;
            const chatId = msg.chat.id;

            // Only process messages from Admin
            if (msg.from && msg.from.id !== ADMIN_USER_ID) {
                return res.status(200).json({ ok: true });
            }

            const textContent = msg.text || msg.caption || "";

            if (textContent.startsWith('/start') || textContent.startsWith('/help')) {
                await sendMsg(
                    chatId,
                    "<b>🦄 Unicorn Exclusive LK Bot Active!</b>\n\nSend or schedule a Cover Photo with caption + FileStore link (<code>start=MULTI_...</code>) to auto-post to the channel."
                );
                return res.status(200).json({ ok: true });
            }

            // Detect FileStore link (start=MULTI_... or start=...)
            if (textContent.includes("start=")) {
                const startCode = textContent.split("start=")[1].split("&")[0].split(/\s+/)[0].trim();
                const token = scramble(startCode);
                const targetLink = `${BASE_URL}/?t=${token}`;

                const inlineKeyboard = {
                    inline_keyboard: [
                        [{ text: "Full Collection.. 😈", url: targetLink }]
                    ]
                };

                // Remove raw https://t.me/... URL from caption while preserving HTML formatting
                let finalCaption = textContent
                    .replace(/https?:\/\/[^\s]+/g, '')
                    .trim();

                if (!finalCaption) {
                    finalCaption = "<b>🦄 UNICORN EXCLUSIVE</b>";
                }

                let postRes = null;

                // A. Use the attached Photo directly if provided
                if (msg.photo && msg.photo.length > 0) {
                    const customPhotoId = msg.photo[msg.photo.length - 1].file_id;
                    postRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            chat_id: CHANNEL_ID,
                            photo: customPhotoId,
                            caption: finalCaption,
                            parse_mode: 'HTML',
                            reply_markup: inlineKeyboard
                        })
                    });
                }

                // B. Fallback to Default Banner if no photo was attached
                if (!postRes || !postRes.ok) {
                    postRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            chat_id: CHANNEL_ID,
                            photo: DEFAULT_BANNER,
                            caption: finalCaption,
                            parse_mode: 'HTML',
                            reply_markup: inlineKeyboard
                        })
                    });
                }

                const resJson = await postRes.json();
                if (resJson.ok) {
                    await sendMsg(chatId, "✅ <b>Published to Unicorn Exclusive LK!</b>");
                } else {
                    await sendMsg(chatId, `❌ Error: ${resJson.description}`);
                }

                return res.status(200).json({ ok: true });
            }
        }
    } catch (err) {
        console.error("Handler error:", err);
    }

    return res.status(200).json({ ok: true });
}
