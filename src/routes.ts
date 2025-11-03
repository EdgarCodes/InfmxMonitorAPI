import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { getDBConnection } from "./remote/database";
import { WebSocket } from "ws";
import odbc from "odbc";
import { Job } from "./models/job";
import { getBu } from "./utils/utils";
import { getServerStatus } from "./controller/engine"
import { getSessionDetails, getSessions, getRecentSessions } from "./controller/sessions";
import { onstatCommand } from "./remote/command";
import { getTableLockSummary } from "./controller/lock";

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
        const query = req.query as { server: string; };
        const serverType = getBu(query.server)

        if(!query.server || !serverType) { 
            socket.send('{"status": "Must provide required params server and serverType. Closing connection...", "code": 1}');
            socket.close()
        }

        // Attempt connection to database
        let connection:odbc.Connection;
        try {
            connection = await getDBConnection(query.server, serverType, "sysmaster")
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
                    case "sessions":
                        const sessions = await getSessions(connection, job.details?.["orderBy"])
                        socket.send(JSON.stringify(sessions));
                        break;
                    case "recent-sessions":
                        const recentSessions = await getRecentSessions(connection)
                        socket.send(JSON.stringify(recentSessions));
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
                    case "locks-summary":
                        const locksSummary = await getTableLockSummary(connection, job.details?.["orderBy"])
                        socket.send(JSON.stringify(locksSummary));
                        break;
                    case "onstat":
                        const onstatCMD = job.details?.["onstatCMD"]

                        if(onstatCMD == "-g ses"){
                            const onstatSID = job.details?.["sessionID"]
                            if (typeof onstatSID === "string" && !isNaN(Number(onstatSID))) {
                                socket.send(JSON.stringify({ cmdResult: "Session ID is not valid" }));
                                break;
                            }
                            else {
                                const onstatRes = await onstatCommand(String(query.server), [onstatCMD, onstatSID])
                                socket.send(JSON.stringify({ cmdResult: onstatRes }));
                                break;
                            }
                        }
                        else {
                            socket.send('{"cmdResult": "Provided onstat command not found"}');
                            break;
                        }
                    case "quit":
                        socket.close();
                        break;
                    default:
                        socket.send(`invalid action provided: ${job.action}`);
                }
            } catch (error) {
                socket.send(`Error occured executing job: ${msg.toString()} Error: ${error}`);
            }
        });

        socket.on("error", async (err) => {
            console.error("WebSocket error:", err);
            socket.close();
            if(connection) {
                // @ts-ignore
                await connection.close()
            }
        });

        socket.on("close", async () => {
            console.log("Client disconnected");
            
            if(connection) {
                // @ts-ignore
                await connection.close()
            }
        });
    })

}

export default routes;