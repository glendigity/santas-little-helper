// Practice app for SLH. It has faults planted on purpose: ../ANSWERS.md lists them.
// Run: node practice/app/server.mjs [port]   Binds to 127.0.0.1 only. All data is in memory.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { page } from './page.mjs';

const port = Number(process.argv[2] ?? 4870);
const sessions = new Map();

const seed = () => ({
  items: ['Milk', 'Oats', 'Bananas', 'Chickpeas', 'Rice', 'Tomatoes'].map((name, i) => ({ id: i + 1, name, by: i % 2 ? 'Sam' : 'Priya' })),
  recipes: [
    { id: 1, name: 'Tomato pasta', serves: 4, minutes: 25, note: 'Kids like it plain.' },
    { id: 2, name: 'Chickpea curry', serves: 4, minutes: 40, note: 'Freezes well.' },
    { id: 3, name: 'Banana pancakes', serves: 2, minutes: 15, note: '' },
  ],
  plan: {},
  invites: [],
});

const body = async (req) => {
  let text = '';
  for await (const chunk of req) text += chunk;
  return text ? JSON.parse(text) : {};
};

createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${port}`);
  const send = (status, data, headers = {}) => {
    res.writeHead(status, { 'content-type': 'application/json', ...headers });
    res.end(JSON.stringify(data));
  };
  if (url.pathname === '/dev/sign-in') {
    const id = randomUUID();
    sessions.set(id, { person: null, ...seed() });
    res.writeHead(302, { 'set-cookie': `larder=${id}; Path=/; HttpOnly; SameSite=Lax`, location: '/' });
    return res.end();
  }
  if (!url.pathname.startsWith('/api/')) {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end(page);
  }
  const s = sessions.get(/larder=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1]);
  if (!s) return send(401, { error: 'signed out' });

  const route = `${req.method} ${url.pathname.replace(/\d+$/, ':id')}`;
  const id = Number(url.pathname.match(/(\d+)$/)?.[1]);
  switch (route) {
    case 'GET /api/me':
      return send(200, { person: s.person });
    case 'POST /api/person':
      s.person = (await body(req)).person;
      return send(200, { person: s.person });
    case 'GET /api/home':
      return send(200, { toBuy: s.items.length + 1, recipes: s.recipes.length, planned: Object.keys(s.plan).length });
    case 'GET /api/items':
      return send(200, s.items);
    case 'POST /api/items':
      s.items.push({ id: Date.now(), name: (await body(req)).name, by: s.person });
      return send(201, {});
    case 'DELETE /api/items/:id':
      s.items = s.items.filter((i) => i.id !== id);
      return send(200, {});
    case 'GET /api/recipes': {
      const q = url.searchParams.get('q') ?? '';
      if (q.length > 12) return send(422, { error: 'query too long' });
      const words = q.toLowerCase().split(/\s+/).filter(Boolean);
      return send(200, s.recipes.filter((r) => words.every((w) => r.name.toLowerCase().includes(w))));
    }
    case 'GET /api/recipes/:id':
      return send(200, s.recipes.find((r) => r.id === id) ?? null);
    case 'PUT /api/recipes/:id': {
      const { name, note } = await body(req);
      Object.assign(s.recipes.find((r) => r.id === id), { name, note });
      return send(200, {});
    }
    case 'GET /api/plan':
      return send(200, s.plan);
    case 'POST /api/plan': {
      const { day, recipe } = await body(req);
      s.plan[day] = recipe;
      return send(200, {});
    }
    case 'GET /api/ideas':
      await new Promise((r) => setTimeout(r, 14000));
      return send(200, ['Lentil soup', 'Veggie fried rice', 'Oat and banana muffins']);
    case 'POST /api/invites':
      s.invites.push((await body(req)).email);
      return send(201, {});
    default:
      return send(404, { error: 'not found' });
  }
}).listen(port, '127.0.0.1', () => console.log(`Larder on http://127.0.0.1:${port}`));
