import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { DuoWorldRoom } from './rooms/DuoWorldRoom.js';
import dotenv from 'dotenv';

dotenv.config();

const PORT = Number(process.env.PORT) || 2567;
const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', game: 'DUO SURVIVAL' });
});

const httpServer = createServer(app);
const gameServer = new Server({
  transport: new WebSocketTransport({ server: httpServer }),
});

gameServer.define('duo_world', DuoWorldRoom).filterBy(['roomCode']);

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`DUO SURVIVAL Colyseus Server listening on ws://0.0.0.0:${PORT}`);
});
