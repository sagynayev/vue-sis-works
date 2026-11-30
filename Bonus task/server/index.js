import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

const tokens = new Set();
const chats = [
  { id: '1', name: 'alex', avatar: 'a', color: '#7289da', unread: 0 },
  { id: '2', name: 'mira', avatar: 'm', color: '#e58a76', unread: 1 },
  { id: '3', name: 'study group', avatar: 's', color: '#6db39c', unread: 0 },
  { id: '4', name: 'dana', avatar: 'd', color: '#b58fc9', unread: 0 }
];

const messages = {
  '1': [
    { id: '1', text: 'hey, how is the vue project going?', mine: false, time: '10:10' },
    { id: '2', text: 'pretty good. just finishing the chat page', mine: true, time: '10:12' }
  ],
  '2': [{ id: '3', text: 'are we meeting after class?', mine: false, time: '09:45' }],
  '3': [{ id: '4', text: 'remember to send your part today', mine: false, time: '08:30' }],
  '4': [{ id: '5', text: 'hi! did you see the new task?', mine: false, time: 'yesterday' }]
};

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

async function body(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 10000) throw new Error('too large');
  }
  return JSON.parse(text || '{}');
}

function timeNow() {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;

  try {
    if (path === '/api/login' && req.method === 'POST') {
      const data = await body(req);
      if (data.email !== 'student@example.com' || data.password !== '123456') return send(res, 401, { error: 'wrong email or password' });
      const token = randomUUID();
      tokens.add(token);
      return send(res, 200, { token, user: { name: 'student', email: data.email } });
    }

    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (!tokens.has(token)) return send(res, 401, { error: 'please log in again' });

    if (path === '/api/me' && req.method === 'GET') return send(res, 200, { name: 'student', email: 'student@example.com' });

    if (path === '/api/chats' && req.method === 'GET') {
      return send(res, 200, chats.map(chat => ({ ...chat, lastMessage: messages[chat.id].at(-1)?.text || '' })));
    }

    const match = path.match(/^\/api\/chats\/([^/]+)\/(messages|read)$/);
    if (!match || !messages[match[1]]) return send(res, 404, { error: 'chat not found' });
    const chatId = match[1];

    if (match[2] === 'messages' && req.method === 'GET') return send(res, 200, messages[chatId]);

    if (match[2] === 'read' && req.method === 'POST') {
      chats.find(chat => chat.id === chatId).unread = 0;
      return send(res, 200, { ok: true });
    }

    if (match[2] === 'messages' && req.method === 'POST') {
      const data = await body(req);
      const text = String(data.text || '').trim();
      if (!text || text.length > 500) return send(res, 400, { error: 'message must be 1 to 500 characters' });
      const message = { id: randomUUID(), text, mine: true, time: timeNow() };
      messages[chatId].push(message);
      setTimeout(() => {
        messages[chatId].push({ id: randomUUID(), text: 'got it, thanks!', mine: false, time: timeNow() });
        chats.find(chat => chat.id === chatId).unread++;
      }, 1500);
      return send(res, 201, message);
    }

    send(res, 404, { error: 'not found' });
  } catch {
    send(res, 400, { error: 'bad request' });
  }
});

server.listen(3001, '127.0.0.1', () => console.log('mock server: http://127.0.0.1:3001'));
