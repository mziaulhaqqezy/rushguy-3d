import cors from 'cors';
import express from 'express';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import { SERVER_PORT } from '../shared/constants.js';
import type { ClientPlayerStatePayload, EmoteType, PlayerCustomization, RoomConfig } from '../shared/types.js';
import { RoomManager, type PlayerIdentityPayload } from './roomManager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_CLIENT_DIR = path.resolve(__dirname, '../dist/client');

const app = express();
app.use(cors());
app.use(express.json());

function getLanIps(): string[] {
  const ips: string[] = [];
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    if (!list) continue;
    for (const net of list) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const roomManager = new RoomManager(io);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, game: 'rushGuy!', timestamp: Date.now() });
});

app.get('/api/network-info', (_req, res) => {
  res.json({ lanIps: getLanIps(), clientPort: 5173, serverPort: SERVER_PORT });
});

app.get('/api/rooms', (_req, res) => {
  res.json({ rooms: roomManager.getPublicRooms() });
});

// Serve built client bundle in production / single-port tunnel mode
if (fs.existsSync(path.join(DIST_CLIENT_DIR, 'index.html'))) {
  app.use(express.static(DIST_CLIENT_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      return next();
    }
    res.sendFile(path.join(DIST_CLIENT_DIR, 'index.html'));
  });
}

io.on('connection', (socket) => {
  socket.emit('room:list', roomManager.getPublicRooms());

  socket.on('ping:check', (sentAt: number) => {
    socket.emit('ping:reply', sentAt);
  });

  socket.on('room:list_request', () => {
    socket.emit('room:list', roomManager.getPublicRooms());
  });

  socket.on(
    'room:create',
    (
      payload: PlayerIdentityPayload & { isPublic?: boolean; config?: Partial<RoomConfig> },
      ack?: (res: { ok: boolean; roomCode?: string; playerId?: string }) => void
    ) => {
      const room = roomManager.createRoom(
        socket,
        payload,
        false,
        payload.isPublic !== false,
        payload.config
      );
      ack?.({ ok: true, roomCode: room.code, playerId: socket.id });
    }
  );

  socket.on(
    'room:join',
    (
      payload: PlayerIdentityPayload & { roomCode: string },
      ack?: (res: { ok: boolean; error?: string; playerId?: string }) => void
    ) => {
      const res = roomManager.joinRoom(socket, payload.roomCode, payload);
      ack?.(res);
    }
  );

  socket.on(
    'room:rejoin',
    (
      payload: { roomCode: string; playerToken: string },
      ack?: (res: { ok: boolean; playerId?: string; error?: string }) => void
    ) => {
      const res = roomManager.rejoinRoom(socket, payload.roomCode, payload.playerToken);
      ack?.(res);
    }
  );

  socket.on(
    'room:quickplay',
    (payload: PlayerIdentityPayload & { config?: Partial<RoomConfig> }) => {
      roomManager.quickPlay(socket, payload, payload.config);
    }
  );

  socket.on('room:config', (config: Partial<RoomConfig>) => {
    roomManager.updateConfig(socket, config);
  });

  socket.on('room:leave', () => {
    roomManager.leaveRoom(socket, true);
  });

  socket.on(
    'player:customize',
    (payload: {
      customization?: PlayerCustomization;
      nickname?: string;
      title?: string;
      avatarUrl?: string;
      avatarFrame?: string;
    }) => {
      roomManager.updateCustomization(socket, payload);
    }
  );

  socket.on('lobby:chat', (text: string) => {
    roomManager.handleLobbyChat(socket, text);
  });

  socket.on('player:emote', (emote: EmoteType) => {
    roomManager.handleEmote(socket, emote);
  });

  socket.on('player:ready', () => {
    roomManager.toggleReady(socket);
  });

  socket.on('match:start', () => {
    roomManager.startMatch(socket);
  });

  socket.on('match:rematch', () => {
    roomManager.rematch(socket);
  });

  socket.on('player:state', (data: ClientPlayerStatePayload) => {
    roomManager.handlePlayerState(socket, data);
  });

  socket.on('disconnect', () => {
    // Allow 45s grace window so page refreshes can auto-rejoin seamlessly
    roomManager.leaveRoom(socket, false);
  });
});

const PORT = Number(process.env.PORT || SERVER_PORT);
server.listen(PORT, '0.0.0.0', () => {
  console.log(`[Tumble Rush 3D Server] Listening on http://0.0.0.0:${PORT}`);
});
