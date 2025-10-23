import Fastify, { FastifyInstance } from 'fastify'
import websocketPlugin from "@fastify/websocket";
import routes from './src/routes';

// Server
const server: FastifyInstance = Fastify({ logger: { level: 'debug'}, https: {rejectUnauthorized: false}});

// Websockets
server.register(websocketPlugin);

// Routes
server.register(routes);

// Server start
const start = async () => {
    try {
      await server.listen({ host: "0.0.0.0", port: 8080 })
    } catch (err) {
      server.log.error(err)
      process.exit(1)
    }
}

start()