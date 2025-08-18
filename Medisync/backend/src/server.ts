import http from 'http';
import { Server } from 'socket.io';
import app from './app';
import { config } from './config';
import registerSocketHandlers from './sockets';

const port = Number(config.port);

const httpServer = http.createServer(app);
export const io = new Server(httpServer, {
  cors: {
    origin: [config.cors.origin_web, config.cors.origin_mobile],
    credentials: true
  }
});

registerSocketHandlers(io);

httpServer.listen(port, () => {
  console.log(`[medisync] server listening on ${port}`);
});



