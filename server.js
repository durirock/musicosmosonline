const http = require('http');
const WebSocket = require('ws');
const fs = require('fs');
const path = require('path');
const geoip = require('geoip-lite');
const manada = require('./manada');   // salas de los Lobos (y Yemanya)

// --- CONFIGURACIÓN ---
const PORT = process.env.PORT || 8080;
const LOG_FILE = path.join(__dirname, 'historia_cosmos.jsonl');
const INDEX_FILE = path.join(__dirname, 'public', 'index.html');

// ═══════════════════════════════════════════════════════════════
// UN SOLO HOGAR, VARIAS PUERTAS — cada dominio abre su universo en "/"
// Todos los dominios sirven la misma carpeta 'public', así que
// dominio.com/kpweb, dominio.com/killerpendiente, etc. funcionan en todos.
// Solo cambia la portada. Para cambiar la puerta de un dominio: edita esta lista.
// ═══════════════════════════════════════════════════════════════
const PUERTAS = {
    'musicosmosonline.com': 'index.html',              // Musicosmos
    'chamalnquimyst.com': 'chamalnquimyst.html',       // Sol de Voluntad
    'chamalnquimystlabs.com': 'labs/index.html',        // Chamalnquimyst Labs
    'wildmedicine.cl': 'chamalnquimyst.html',          // (por decidir)
};
function portadaDe(req) {
    const host = String(req.headers.host || '').toLowerCase().split(':')[0].replace(/^www\./, '');
    return path.join(__dirname, 'public', PUERTAS[host] || 'index.html');
}

// ═══════════════════════════════════════════════════════════════
// CUERPO CALLOSO — tracking de Killer Pendiente (singleton)
// ═══════════════════════════════════════════════════════════════
let kpSocket = null;

// --- SERVIDOR HTTP (Web + Logs) --- ORIGINAL INTACTO ---
const server = http.createServer((req, res) => {

    // 1. RUTA SECRETA: Descargar Logs (Estudio Sociológico) — ORIGINAL
    if (req.url === '/bita-cora-secreta') {
        fs.readFile(LOG_FILE, (err, data) => {
            if (err) {
                res.writeHead(404);
                res.end("Aun no hay historia registrada.");
                return;
            }
            res.writeHead(200, {
                'Content-Type': 'application/json',
                'Content-Disposition': 'attachment; filename="historia_cosmos.jsonl"'
            });
            res.end(data);
        });

    // 2. NUEVO: /health para verificar estado del ecosistema
    } else if (req.url === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });   // el planeta de los Lobos lo consulta también desde GitHub Pages
        res.end(JSON.stringify({
            status: 'ok',
            players: Object.keys(players).length,
            kp_connected: kpSocket !== null,
            manada: manada.estado(),
            timestamp: new Date().toISOString()
        }));

    // 3. RUTA PRINCIPAL: Mostrar el Juego (Frontend) — ORIGINAL
    } else if (req.url.split('?')[0] === '/' || req.url === '/index.html') {
        // "/" abre la puerta del dominio; "/index.html" es siempre Musicosmos
        const portada = req.url === '/index.html' ? INDEX_FILE : portadaDe(req);
        fs.readFile(portada, (err, data) => {
            if (err) {
                console.error("Error leyendo HTML:", err);
                res.writeHead(404);
                res.end("Error: No encuentro el archivo 'index.html' en la carpeta 'public'.");
                return;
            }
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(data);
        });

    // 3b. LA CLARA · la dirección es la coordenada: en los dominios cuya puerta es el Sol,
    //     dominio.com/<yema> abre el cosmos de Chamalnquimyst en la coordenada de esa yema
    } else if (yemaDeRuta(req)) {
        fs.readFile(path.join(__dirname, 'public', 'chamalnquimyst.html'), 'utf8', (err, html) => {
            if (err) { res.writeHead(404); res.end('Sin cosmos.'); return; }
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(html.replace(/<head>/i, '<head><base href="/">'));
        });

    // 4. NUEVO: atajo a Mundo Interior
    } else if (req.url === '/mundointerior' || req.url === '/mundointerior/') {
        res.writeHead(302, { 'Location': '/mundointerior_completo.html' });
        res.end();

    // 5. NUEVO: cualquier otro archivo de 'public' (las partes del ecosistema)
    } else {
        servirPublico(req, res);
    }
});

// --- LA CLARA: yemas registradas en public/clara/clara.json ---
function yemaDeRuta(req) {
    const host = String(req.headers.host || '').toLowerCase().split(':')[0].replace(/^www\./, '');
    if (PUERTAS[host] !== 'chamalnquimyst.html') return null;              // solo donde la puerta es el Sol
    // /yemanya = la coordenada en el cosmos; /yemanya/ = la app misma
    const m = /^\/([a-z0-9-]+)$/i.exec(req.url.split('?')[0]); if (!m) return null;
    try {
        const reg = JSON.parse(fs.readFileSync(path.join(__dirname, 'public', 'clara', 'clara.json'), 'utf8'));
        const y = (reg.yemas || []).find((q) => q.id === m[1].toLowerCase() && q.id !== 'sol');
        return y ? y.id : null;
    } catch (e) { return null; }
}

// --- ARCHIVOS ESTÁTICOS DE 'public' ---
const PUBLIC_DIR = path.join(__dirname, 'public');
const TIPOS = {
    '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
    '.cegg': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
    '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
    '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.mp4': 'video/mp4', '.webm': 'video/webm',
    '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.woff2': 'font/woff2'
};
function servirPublico(req, res) {
    let ruta;
    try { ruta = decodeURIComponent(req.url.split('?')[0]); } catch (e) { ruta = ''; }
    const archivo = path.join(PUBLIC_DIR, path.normalize(ruta));
    // nada fuera de 'public' (ni historia_cosmos.jsonl ni server.js)
    if (!ruta || !archivo.startsWith(PUBLIC_DIR + path.sep)) {
        res.writeHead(404); res.end("Ruta desconocida en el Musicosmos."); return;
    }
    fs.stat(archivo, (err, st) => {
        // una carpeta (p. ej. /kpweb): se sirve su index.html; sin la barra final se redirige para que las rutas relativas funcionen
        if (!err && st.isDirectory()) {
            if (!ruta.endsWith('/')) { res.writeHead(301, { 'Location': ruta + '/' + (req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '') }); res.end(); return; }
            const indice = path.join(archivo, 'index.html');
            return fs.stat(indice, (e2, st2) => {
                if (e2 || !st2.isFile()) { res.writeHead(404); res.end("Ruta desconocida en el Musicosmos."); return; }
                res.writeHead(200, { 'Content-Type': TIPOS['.html'], 'Content-Length': st2.size });
                fs.createReadStream(indice).pipe(res);
            });
        }
        if (err || !st.isFile()) { res.writeHead(404); res.end("Ruta desconocida en el Musicosmos."); return; }
        res.writeHead(200, {
            'Content-Type': TIPOS[path.extname(archivo).toLowerCase()] || 'application/octet-stream',
            'Content-Length': st.size
        });
        fs.createReadStream(archivo).pipe(res);
    });
}

const wss = new WebSocket.Server({ server });

const players = {};
let playerCounter = 1;

// Función del Escriba — ORIGINAL INTACTA
function registrarEvento(tipo, datos) {
    const entrada = { ts: new Date().toISOString(), tipo: tipo, ...datos };
    fs.appendFile(LOG_FILE, JSON.stringify(entrada) + '\n', (err) => {
        if (err) console.error("Error log:", err);
    });
}

console.log(`Iniciando Observatorio en puerto ${PORT}...`);

wss.on('connection', (ws, req) => {

    // --- GEOLOCALIZACIÓN — ORIGINAL INTACTA ---
    const serverAssignedPlayerId = `Viajero-${playerCounter++}`;

    let ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    if (ip && ip.includes(',')) ip = ip.split(',')[0].trim();

    const geo = geoip.lookup(ip);
    let ubicacion = "Espacio Profundo";
    let pais = "XX";

    if (geo) {
        ubicacion = `${geo.city || 'Desconocido'}, ${geo.country}`;
        pais = geo.country;
    } else if (ip === '::1' || ip === '127.0.0.1') {
        ubicacion = "Base Local";
        pais = "LOC";
    }

    console.log(`Conexión: ${serverAssignedPlayerId} [${ubicacion}]`);
    registrarEvento('CONEXION', { id: serverAssignedPlayerId, ubicacion, pais });

    players[serverAssignedPlayerId] = {
        ws, username: serverAssignedPlayerId, location: ubicacion, lastPosition: null
    };

    // Sincronización inicial — ORIGINAL INTACTA
    for (const id in players) {
        if (id !== serverAssignedPlayerId && players[id].lastPosition) {
            ws.send(JSON.stringify({
                type: 'move',
                id: players[id].username,
                ...players[id].lastPosition,
                location: players[id].location
            }));
        }
    }

    ws.on('message', message => {
        try {
            const msgString = message.toString();
            const data = JSON.parse(msgString);

            // ═══════════════════════════════════════════════════
            // CUERPO CALLOSO — Bloque nuevo, no toca nada original
            // ═══════════════════════════════════════════════════

            // LA MANADA — Lobos y Yemanya: salas propias, fuera de 'players'
            if (manada.mensaje(ws, data, msgString)) { delete players[serverAssignedPlayerId]; return; }

            // ¿Es KP anunciándose?
            if (data.type === 'KP_HELLO') {
                ws.isKP = true;
                kpSocket = ws;
                // Sacar de players (no es un jugador browser)
                delete players[serverAssignedPlayerId];
                console.log(`[KP] ✅ Killer Pendiente conectado [${ubicacion}]`);
                ws.send(JSON.stringify({
                    type: 'KP_ACK',
                    status: 'connected',
                    players: Object.keys(players).length
                }));
                // Avisar a browsers que KP está online
                wss.clients.forEach(client => {
                    if (client !== kpSocket && client.readyState === WebSocket.OPEN) {
                        client.send(JSON.stringify({ type: 'KP_STATUS', online: true }));
                    }
                });
                return;
            }
            // ALSINEA — encuentro sin palabras: solo se reparte entre quienes se anunciaron como Alsinea.
            // No pasa por 'players', no inyecta ubicación y no llega a Musicosmos.
            if (data.type === 'ALSINEA_HELLO') { ws.alsinea = true; return; }
            if (data.type === 'ALSINEA') {
                if (!ws.alsinea || msgString.length > 600) return;
                wss.clients.forEach(client => {
                    if (client !== ws && client.alsinea && client.readyState === WebSocket.OPEN) client.send(msgString);
                });
                return;
            }
            // ⚡ BISTURÍ MICELATOR — browser → KP
                        if (data.type === 'MICELATOR_TASK') {
                            if (kpSocket && kpSocket.readyState === WebSocket.OPEN) {
                                kpSocket.send(msgString);
                                console.log(`[Micelator] ⚡ → KP: "${data.task}"`);
                            } else {
                                ws.send(JSON.stringify({ type: 'MICELATOR_ACK', ok: false, error: 'KP offline' }));
                            }
                            return;
                        }
            // Mensajes de KP → rebroadcast a todos los browsers
            if (ws.isKP) {
                wss.clients.forEach(client => {
                    if (client !== kpSocket && client.readyState === WebSocket.OPEN) {
                        client.send(msgString);
                    }
                });
                console.log(`[KP] 📡 → ${Object.keys(players).length} browsers: ${msgString.slice(0, 60)}`);
                return;
            }

            // ═══════════════════════════════════════════════════
            // FIN BLOQUE KP — todo lo que sigue es ORIGINAL INTACTO
            // ═══════════════════════════════════════════════════

            if (data.id && players[serverAssignedPlayerId].username !== data.id) {
                players[serverAssignedPlayerId].username = data.id;
            }

            // Inyectar ubicación al mensaje — ORIGINAL
            data.location = players[serverAssignedPlayerId].location;

            if (data.type === 'move') {
                players[serverAssignedPlayerId].lastPosition = {
                    x: data.x, y: data.y, z: data.z, yaw: data.yaw, pitch: data.pitch
                };
            } else if (data.type === 'note_on') {
                registrarEvento('INTERACCION_MUSICAL', {
                    autor: data.id,
                    origen: players[serverAssignedPlayerId].location,
                    nota: data.note,
                    velocidad: data.velocity
                });
            }

            // Broadcast a TODOS — ORIGINAL INTACTO (KP excluido)
            const finalMsg = JSON.stringify(data);
            wss.clients.forEach(client => {
                if (client !== kpSocket && !client.esManada && client.readyState === WebSocket.OPEN) {
                    client.send(finalMsg);
                }
            });

        } catch (e) { console.error(e); }
    });

    ws.on('close', () => {
        if (ws.esManada) { manada.cierra(ws); return; }
        // ¿Era KP?
        if (ws.isKP) {
            kpSocket = null;
            console.log('[KP] ⚠️  Killer Pendiente desconectado.');
            wss.clients.forEach(client => {
                if (client.readyState === WebSocket.OPEN) {
                    client.send(JSON.stringify({ type: 'KP_STATUS', online: false }));
                }
            });
            return;
        }

        // Era browser — ORIGINAL INTACTO
        const p = players[serverAssignedPlayerId];
        if (p) {
            registrarEvento('DESCONEXION', { id: p.username });
            delete players[serverAssignedPlayerId];
            const disconnectMsg = JSON.stringify({ type: 'disconnect', id: p.username });
            wss.clients.forEach(client => {
                if (!client.esManada && client.readyState === WebSocket.OPEN) client.send(disconnectMsg);
            });
        }
    });
});

// ORIGINAL INTACTO
server.listen(PORT, '0.0.0.0', () => {
    console.log(`--> Servidor listo en puerto ${PORT}`);
    console.log(`--> Sirviendo desde: ${INDEX_FILE}`);
    console.log(`--> /health para estado del ecosistema`);
    console.log(`--> /bita-cora-secreta para logs`);
    // la wifi de la casa: desde el celular se entra con la IP de este computador
    try { const red = require('os').networkInterfaces(); Object.values(red).flat().filter((i) => i && i.family === 'IPv4' && !i.internal)
        .forEach((i) => console.log(`--> En la wifi de la casa: http://${i.address}:${PORT}/lobos/`)); } catch (e) {}
});
