/**
 * Aviso al Telegram del administrador. Va en texto plano: el contenido puede
 * venir de un cliente y un Markdown inválido haría fallar el envío.
 * Nunca tira error. Llamarlo dentro de `after()` para que la función
 * serverless no se corte antes de mandarlo.
 */
export async function notifyAdmin(text: string): Promise<void> {
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  const token  = process.env.TELEGRAM_BOT_TOKEN;
  if (!chatId || !token) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal:  AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("Telegram aviso:", res.status);
  } catch (err) {
    console.error("Telegram aviso:", err instanceof Error ? err.message : err);
  }
}
