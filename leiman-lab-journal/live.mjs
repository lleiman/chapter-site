import { createHmac, randomUUID } from 'node:crypto';

const viewerLimit = 8;
const leaseMs = 85_000; // Background tabs can poll only once per minute.
const modes = new Set(['audio', 'camera', 'screen']);
const uuid = /^[a-f0-9-]{36}$/;
const fail = (status, code) => ({ status, body: { error: code } });
const ok = (body = {}) => ({ status: 200, body });

function validDescription(description, type) {
  return description?.type === type && typeof description.sdp === 'string'
    && description.sdp.length <= 24_000 && description.sdp.startsWith('v=0');
}

export function createLiveRoom({
  now = Date.now,
  turnUrl = process.env.LIVE_TURN_URL,
  turnSecret = process.env.LIVE_TURN_SECRET,
} = {}) {
  let room;
  function iceServers() {
    const servers = [{ urls: 'stun:stun.l.google.com:19302' }];
    if (turnUrl && turnSecret) {
      const username = Math.floor(now() / 1000 + 7200) + ':' + randomUUID();
      const credential = createHmac('sha1', turnSecret).update(username).digest('base64');
      servers.push({ urls: turnUrl, username, credential });
    }
    return servers;
  }

  function current() {
    const cutoff = now() - leaseMs;
    if (room?.seenAt < cutoff) room = undefined;
    if (room) {
      for (const [id, viewer] of room.viewers) {
        if (viewer.seenAt < cutoff) room.viewers.delete(id);
      }
    }
    return room;
  }

  function state(active) {
    return active
      ? { id: active.id, mode: active.mode, startedAt: active.startedAt, notes: active.notes }
      : { id: null };
  }

  function handle(action, body, { owner, hostKey, viewerKey, client }) {
    const active = current();
    if (action === 'state') return ok(state(active));
    if (action === 'login' || action === 'start') {
      if (!owner) return fail(401, 'password');
      if (action === 'login') return ok();
      if (!modes.has(body.mode)) return fail(400, 'mode');
      if (active) return fail(409, 'occupied');
      const startedAt = now();
      room = {
        id: randomUUID(), key: randomUUID(), mode: body.mode, startedAt,
        seenAt: startedAt, viewers: new Map(), notes: [], nextNote: 1, audioChunks: [], audioSeq: 0, sampleRate: body.mode === 'audio' && body.sampleRate === 48000 ? 48000 : 24000,
      };
      return ok({ ...state(room), key: room.key, iceServers: iceServers() });
    }
    if (!active || body.room !== active.id) return fail(409, 'ended');

    if (['view', 'answer', 'leave', 'listen'].includes(action)) {
      if (typeof viewerKey !== 'string' || !uuid.test(viewerKey)) return fail(400, 'viewer');
      const viewer = active.viewers.get(viewerKey);
      if (viewer && viewer.client !== client) return fail(403, 'viewer');
      if (action === 'leave') {
        active.viewers.delete(viewerKey);
        return ok();
      }
      if (action === 'listen') {
        if (active.mode !== 'audio') return fail(400, 'mode');
        if (!viewer) {
          const sameClient = [...active.viewers.values()].filter(v => v.client === client).length;
          if (active.viewers.size >= viewerLimit || sameClient >= 3) return fail(429, 'full');
          active.viewers.set(viewerKey, { client, seenAt: now() });
        } else viewer.seenAt = now();
        const after = Number.isSafeInteger(body.after) && body.after >= 0 ? body.after : null;
        const chunks = after === null ? active.audioChunks.slice(-4) : active.audioChunks.filter(c => c.seq > after).slice(-16);
        return ok({ chunks, sampleRate: active.sampleRate });
      }
      if (action === 'answer') {
        if (!viewer?.offer || !validDescription(body.description, 'answer')) return fail(400, 'answer');
        viewer.seenAt = now();
        viewer.answer = { type: 'answer', sdp: body.description.sdp };
        return ok();
      }
      if (viewer) {
        viewer.seenAt = now();
        return ok({ offer: viewer.offer });
      }
      const sameClient = [...active.viewers.values()].filter(v => v.client === client).length;
      if (active.viewers.size >= viewerLimit || sameClient >= 3) return fail(429, 'full');
      active.viewers.set(viewerKey, { client, seenAt: now() });
      return ok({ iceServers: iceServers() });
    }

    if (hostKey !== active.key) return fail(401, 'host');
    switch (action) {
      case 'host':
        active.seenAt = now();
        return ok({
          ...state(active),
          viewers: [...active.viewers].map(([id, viewer]) => ({ id, answer: viewer.answer })),
        });
      case 'audio': {
        if (active.mode !== 'audio' || typeof body.pcm !== 'string' || body.pcm.length > 88000 || body.pcm.length < 4
          || !/^[A-Za-z0-9+/]+={0,2}$/.test(body.pcm) || body.pcm.length % 4) return fail(400, 'audio');
        const bytes = Buffer.from(body.pcm, 'base64');
        if (!bytes.length || bytes.length % 4 || bytes.length > 65536) return fail(400, 'audio');
        active.seenAt = now();
        active.audioChunks.push({ seq: ++active.audioSeq, pcm: body.pcm });
        if (active.audioChunks.length > 36) active.audioChunks.shift();
        return ok();
      }
      case 'offer': {
        const viewer = active.viewers.get(body.viewer);
        if (!viewer) return fail(404, 'viewer');
        if (!validDescription(body.description, 'offer')) return fail(400, 'offer');
        viewer.offer = { type: 'offer', sdp: body.description.sdp };
        return ok();
      }
      case 'note': {
        const text = typeof body.text === 'string' ? body.text.trim() : '';
        if (!text || text.length > 500) return fail(400, 'note');
        active.notes.push({ id: active.nextNote++, text, at: now() });
        if (active.notes.length > 50) active.notes.shift();
        return ok(state(active));
      }
      case 'stop':
        room = undefined;
        return ok();
      default:
        return fail(404, 'action');
    }
  }

  return { handle };
}
