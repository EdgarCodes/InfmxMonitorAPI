
import odbc from "odbc";
import { InformixSession } from "../models/informix";

export async function getSessions(connection: odbc.Connection, sortBy: string) {
    let orderByClause:string = "t.cpu_time"
    switch (sortBy) {
        case "cpu":
            orderByClause = "t.cpu_time"
            break;
        case "memory": 
            orderByClause = "p.po_usedamt"
            break;
        case "bufferreads": 
            orderByClause = "r.upf_bufreads"
            break;
        case "bufferwrites": 
            orderByClause = "r.upf_bufwrites"
            break;
    }

    try {
        await connection.query(`SET ISOLATION TO DIRTY READ;`);
        const result: odbc.Result<any> = await connection.query(`
            SELECT FIRST 50
                s.sid sid,
                s.pid pid,
                s.username uname,
                s.feprogram application,
                t.statedesc state,
                t.cpu_time cpu,
                r.upf_bufreads bufferreads,
                r.upf_bufwrites bufferwrites,
                p.po_usedamt usedmemory,
                q.sqs_dbname dbname,
                s.hostname hostname,
                q.sqs_statement sql
            FROM
                syssessions s, systcblst t, sysrstcb r, syssqlstat q, syspoollst p
            WHERE
                t.tid = r.tid AND s.sid = r.sid AND s.sid = q.sqs_sessionid AND s.sid = p.po_sid
            ORDER BY
                ${orderByClause} desc;`);

        // Map the resulting rows to your custom InformixSession object
        const mappedResult: InformixSession[] = result.map((row) => {
            return new InformixSession(row.sid, row.pid, row.uname, 
                row.application, row.state, "SELECT", row.cpu, row.usedmemory,
                row.bufferreads, row.bufferwrites, row.dbname, row.hostname, row.sql
            )
        });

        return mappedResult;
    } catch (error) {
        // Log the error for debugging purposes
        console.error("Error fetching sessions from database:", error);

        // You can either rethrow the error or handle it gracefully
        throw new Error("Failed to retrieve sessions from the database. Please try again later.");
    }
}