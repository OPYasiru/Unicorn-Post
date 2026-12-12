export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(200).send('OK');

    const BOT_TOKEN = process.env.BOT_TOKEN;
    const CHANNEL_ID = process.env.CHANNEL_ID;
    const ADMIN_USER_ID = Number(process.env.ADMIN_USER_ID);
    const BASE_URL = process.env.BASE_URL || "https://unlockcontent.vercel.app";
    const DEFAULT_BANNER = process.env.DEFAULT_BANNER || "https://raw.githubusercontent.com/OPYasiru/unlock_content/145908a4c74dc660d851cb68a80cbaeb67df20b4/image.jpg";
    const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET;

    if (!BOT_TOKEN || !CHANNEL_ID || !ADMIN_USER_ID) {
        return res.status(500).send('Missing env vars');
    }

    if (WEBHOOK_SECRET) {
        const incomingSecret = req.headers['x-telegram-bot-api-secret-token'];
        if (incomingSecret !== WEBHOOK_SECRET) {
            return res.status(401).send('Unauthorized');
        }
    }

    const CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
    const SHIFT = Number(process.env.SCRAMBLE_SHIFT || 27);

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
        if (!body || !body.message) return res.status(200).json({ ok: true });

        const msg = body.message;
        const chatId = msg.chat.id;

        if (!msg.from || msg.from.id !== ADMIN_USER_ID) {
            return res.status(200).json({ ok: true });
        }

        const textContent = msg.text || msg.caption || "";

        if (textContent.startsWith('/start') || textContent.startsWith('/help')) {
            await sendMsg(chatId, "🦄 <b>Bot is active!</b>");
            return res.status(200).json({ ok: true });
        }

        if (textContent.includes("start=")) {
            const startCode = textContent.split("start=")[1].split("&")[0].split(/\s+/)[0].trim();
            const token = scramble(startCode);
            const targetLink = `${BASE_URL}/?t=${token}`;

            const inlineKeyboard = {
                inline_keyboard: [
                    [{ text: "Full Collection.. 😈", url: targetLink }]
                ]
            };

            let finalCaption = textContent.replace(/https?:\/\/[^\s]+/g, '').trim();
            if (!finalCaption) {
                finalCaption = "<b>🦄 UNICORN EXCLUSIVE</b>";
            }

            let postRes = null;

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
                await sendMsg(chatId, "✅ <b>Posted!</b>");
            } else {
                await sendMsg(chatId, `❌ <b>Failed:</b> ${resJson.description}`);
            }
        }
    } catch (err) {
        console.error("Handler error:", err);
    }

    return res.status(200).json({ ok: true });
}
