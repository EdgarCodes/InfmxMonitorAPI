import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { getDBConnection } from "./remote/database";
import { WebSocket } from "ws";
import odbc from "odbc";
import { Job } from "./models/job";
import { getServerStatus } from "./controller/utils";
import { getSessionDetails, getSessions } from "./controller/sessions";

async function routes(server: FastifyInstance) {
    server.route({
        method: "GET",
        url: "/",
        handler: async (_: FastifyRequest, reply: FastifyReply) => {
            reply.code(200).send("ready");
        }
    });

    server.get('/ws', { websocket: true }, async (socket: WebSocket, req: FastifyRequest) => {
        // Get values from query params
        const query = req.query as { server: string; serverType: string };

        if(!query.server || !query.serverType) { 
            socket.send('{"status": "Must provide required params server and serverType. Closing connection...", "code": 1}');
            socket.close()
        }

        // Attempt connection to database
        let connection:odbc.Connection;
        try {
            connection = await getDBConnection(query.server, query.serverType, "sysmaster")
            socket.send('{"status": "connected", "code": 0}');
        }catch (error) { 
            socket.send(`{"status": "Connection to database failed with error: ${error}", "code": 1}`)
            socket.close()
        }

        socket.on("message", async (msg) => {
            try {
                const jsonData = JSON.parse(msg.toString());
                const job = Job.fromJSON(jsonData)

                switch (job.action) {
                    case "cpu-sessions":
                        const sessions = await getSessions(connection, job.details?.["orderBy"])
                        socket.send(JSON.stringify(sessions));
                        break;
                    case "session-details":
                        const sessionID = job.details?.["sessionID"]
                        const sessionDetails = await getSessionDetails(connection, sessionID)
                        socket.send(JSON.stringify(sessionDetails));
                        break;
                    case "engine-status":
                        const engineStatus = await getServerStatus(connection)
                        socket.send(engineStatus.toJSON());
                        break;
                    default:
                        socket.send(`invalid action provided: ${job.action}`);
                }
            } catch (error) {
                socket.send(`Error occured executing job: ${msg.toString()} Error: ${error}`);
            }
        });
    })

}

export default routes;