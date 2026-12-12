export class TelegramError extends Error {
  constructor(message, { definite = false, retryAfter = null } = {}) {
    super(message);
    this.definite = definite;
    this.retryAfter = retryAfter;
  }
}

export function telegramTransport({ token, channel, fetcher = fetch }) {
  const configured = Boolean(token && /^(@[a-zA-Z0-9_]+|-100\d+)$/.test(channel || ''));
  async function call(method, input = {}) {
    if (!configured) throw new TelegramError('Telegram не настроен', { definite: true });
    let response, body;
    try {
      response = await fetcher('https://api.telegram.org/bot' + token + '/' + method, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(12_000),
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input)
      });
      body = await response.json();
    } catch {
      throw new TelegramError('Ответ Telegram не получен или не читается');
    }
    if (response.ok && body.ok === true && body.result) return body.result;
    const code = body.error_code;
    const definite = body.ok === false && code === response.status && [400, 401, 403, 404, 429].includes(code);
    const delay = body.parameters?.retry_after;
    throw new TelegramError(definite ? 'Telegram отклонил запрос (HTTP ' + code + ')' : 'Неоднозначный ответ Telegram', {
      definite, retryAfter: definite && code === 429 && Number.isSafeInteger(delay) && delay > 0 ? delay : null
    });
  }

  async function access() {
    if (!configured) return { configured, canPost: false };
    const bot = await call('getMe');
    const chat = await call('getChat', { chat_id: channel });
    if (chat.type !== 'channel' || !Number.isSafeInteger(chat.id) || !Number.isSafeInteger(bot.id)) {
      return { configured, canPost: false };
    }
    const membership = await call('getChatMember', { chat_id: chat.id, user_id: bot.id });
    return {
      configured, botId: bot.id, bot: bot.username, chatId: chat.id, channel: chat.username ?? null,
      canPost: membership.status === 'administrator' && membership.can_post_messages === true
    };
  }

  async function send(placement, permit, parent, timestamp) {
    const { poll, media, copy, link } = placement;
    const chatId = permit.chatId;
    const payload = { chat_id: chatId };
    if (parent) {
      if (parent.chatId !== chatId) throw new TelegramError('Ответ относится к другому каналу', { definite: true });
      payload.reply_parameters = { message_id: parent.messageId, allow_sending_without_reply: false };
    }
    let method = 'sendMessage';
    const content = [copy, link].filter(Boolean).join('\n\n');
    if (poll) {
      method = 'sendPoll';
      Object.assign(payload, {
        question: poll.question, options: poll.options.map(text => ({ text })), is_anonymous: true,
        type: poll.correctIndex == null ? 'regular' : 'quiz'
      });
      if (poll.description) payload.description = poll.description;
      if (poll.preformatted) {
        const offset = poll.description.indexOf(poll.preformatted);
        payload.description_entities = [{ type: 'pre', offset, length: poll.preformatted.length }];
      }
      if (poll.correctIndex != null) {
        payload.correct_option_ids = [poll.correctIndex];
        if (poll.explanation) payload.explanation = poll.explanation;
      }
      if (poll.closeAt) {
        const close = Math.floor(Date.parse(poll.closeAt) / 1000);
        const seconds = close - Math.floor(timestamp / 1000);
        if (seconds < 5 || seconds > 2628000) throw new TelegramError('Дата закрытия опроса вне диапазона API', { definite: true });
        payload.close_date = close;
      }
    } else if (media) {
      const [action, field] = { image: ['sendPhoto', 'photo'], audio: ['sendAudio', 'audio'], video: ['sendVideo', 'video'] }[media.kind];
      method = action;
      payload[field] = media.url;
      if (content) payload.caption = content;
    } else {
      payload.text = content;
      if (link) payload.link_preview_options = { url: link, prefer_large_media: true };
    }
    const result = await call(method, payload);
    if (!Number.isSafeInteger(result.message_id) || result.message_id < 1 ||
        !Number.isSafeInteger(result.date) || result.date <= 0 || result.chat?.id !== chatId) {
      throw new TelegramError('Telegram не подтвердил идентификатор сообщения и канал');
    }
    return {
      provider: 'telegram', messageId: result.message_id, chatId,
      publishedAt: new Date(result.date * 1000).toISOString(),
      evidence: permit.channel ? 'https://t.me/' + permit.channel + '/' + result.message_id : null
    };
  }

  return { configured, access, send };
}
