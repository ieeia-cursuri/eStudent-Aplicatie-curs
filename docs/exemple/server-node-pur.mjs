// Ruta GET /api/stare din capitolul 1, scrisa doar cu Node.js (modulul node:http), fara NestJS.
// Exemplu de comparatie (lectia 1, sectiunea 1.5); nu face parte din aplicatie.
// Pornire, din folderul proiectului:  node docs/exemple/server-node-pur.mjs
// apoi, in alta fereastra:            curl.exe -i http://localhost:3001/api/stare
import { createServer } from 'node:http';

// alt port decat serverul NestJS (3000), ca sa mearga amandoua deodata
const port = Number(process.env.PORT ?? 3001);

// trimite un obiect ca JSON: antetele si transformarea le scriem noi
function sendJson(res, statusCode, body) {
  const text = JSON.stringify(body);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
  });
  res.end(text);
}

// o singura functie primeste TOATE cererile; rutele le alegem cu if
const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  console.log(`${req.method} ${url.pathname}`);

  if (req.method === 'GET' && url.pathname === '/api/stare') {
    sendJson(res, 200, { aplicatie: 'eStudent', versiune: '0.1.0', ora: new Date().toISOString() });
    return;
  }

  // orice alta adresa: 404, cu acelasi raspuns ca NestJS
  sendJson(res, 404, { message: `Cannot ${req.method} ${url.pathname}`, error: 'Not Found', statusCode: 404 });
});

server.listen(port, () => {
  console.log(`Serverul Node.js pur asculta pe http://localhost:${port}/api/stare`);
});
