
import odbc from "odbc";
import { FullInformixSession, InformixLock, InformixSession, InformixSessionDetails, InformixSessionOverview, InformixSessionWait } from "../models/informix";

export async function getSessions(connection: odbc.Connection, orderBy: string) {
    let orderByClause:string = "t.cpu_time"
    switch (orderBy) {
        case "cpu":
            orderByClause = "t.cpu_time"
            break;
        case "memory": 
            orderByClause = "k.memused"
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
                r.sid                           AS sid,
                k.pid                           AS pid,
                k.username                      AS uname,
                k.progname                      AS application,
                k.hostname                      AS hostname,
                t.tid                           AS tid,
                t.statedesc                     AS state,
                t.cpu_time                      AS cpu,
                t.last_run_time                 AS lastrun,
                r.upf_bufreads                  AS bufferreads,
                r.upf_bufwrites                 AS bufferwrites,
                k.memused                       AS usedmemory,
                k.memtotal                      AS totalmemory,
                r.nlocks                        AS locksheld,
                r.upf_rqlock                    AS lockreqs
            FROM
                systcblst t, sysscblst k, sysrstcb r
            WHERE
                t.tid = r.tid AND r.sid = k.sid
            ORDER BY
                ${orderByClause} desc;`);

        // Map the resulting rows to your custom InformixSession object
        const mappedResult: InformixSessionOverview[] = result.map((row) => {
            return new InformixSessionOverview(row.sid, row.pid, row.uname, 
                row.application, row.state, "SELECT", row.cpu, row.usedmemory, row.totalmemory,
                parseInt(row.bufferreads), parseInt(row.bufferwrites), row.hostname, row.tid, 
                row.lockreqs, row.locksheld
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

export async function getSessionDetails(connection: odbc.Connection, sessionID: string) { 
    try{
        await connection.query(`SET ISOLATION TO DIRTY READ;`);

        const sessionResult: odbc.Result<any> = await connection.query(`
            SELECT
                s.sid sid,
                s.pid pid,
                s.username uname,
                s.feprogram application,
                s.connected connectedtime,
                s.hostname hostname,
                t.tid tid,
                t.statedesc state,
                t.cpu_time cpu,
                t.last_run_time lastrun,
                r.upf_bufreads bufferreads,
                r.upf_bufwrites bufferwrites,
                p.po_usedamt usedmemory,
                p.po_freeamt freememory,
                q.sqs_dbname dbname,
                q.sqs_iso isomode,
                q.sqs_lockmode lockmode,
                q.sqs_statement sql,
                s.is_wlatch latchwait,
                s.is_wlock  lockwait,
                s.is_wbuff  bufferwait,
                s.is_wckpt  ckptwait,
                s.is_incrit crittx
            FROM
                syssessions s, systcblst t, sysrstcb r, syssqlstat q, syspoollst p
            WHERE
                t.tid = r.tid AND s.sid = r.sid AND s.sid = q.sqs_sessionid AND s.sid = p.po_sid AND CAST(s.sid AS CHAR(20)) = p.po_name AND s.sid = ${sessionID};`)
        
        const mappedSessionResult: InformixSession[] = sessionResult.map((row) => {
            const sessionWaits = new InformixSessionWait(row.latchwait, row.lockwait, row.bufferwait, row.ckptwait, row.crittx)

            return new InformixSession(row.sid, row.pid, row.uname, 
                row.application, row.state, "SELECT", row.cpu, row.usedmemory, row.freememory,
                parseInt(row.bufferreads), parseInt(row.bufferwrites), row.dbname, row.hostname, row.sql,
                row.isomode, row.lockmode, row.tid, row.lastrun, row.connectedtime, sessionWaits
            )
        });
        
        // TODO make sure there is a return 
        const session = mappedSessionResult[0]
        
        // TODO sysses prof is just a view syssesprof and the data is available on sysrstcb, in other words REMOVE THIS
        const result: odbc.Result<any> = await connection.query(`
            SELECT 
                s.sid,
                s.lockreqs,
                s.locksheld,
                s.lockwts,
                s.isreads,
                s.iswrites,
                s.pagwrites,
                s.pagreads,
                s.seqscans
            FROM syssesprof AS s WHERE s.sid = '${sessionID}'
        `);
        

        const mappedResults: InformixSessionDetails[] = result.map((row) => {
            return new InformixSessionDetails(row.sid, row.lockreqs, row.locksheld, row.lockwts, 
                row.isreads, row.iswrites, row.pagereads, row.pagwrites, row.seqscans, []
            )
        });

        // TODO make sure there is a return 
        let sessionDetails = mappedResults[0]
        
        const lockResult: odbc.Result<any> = await connection.query(`
            SELECT
                l.dbsname, 
                l.tabname, 
                l.rowidlk, 
                l.keynum, 
                l.type, 
                l.owner 
            FROM syslocks AS l  WHERE l.owner = '${sessionID}';
        `);
        
        const mappedLockResults: InformixLock[] = lockResult.map((row) => {
            return new InformixLock(row.dbsname, row.tabname, row.rowidlk, row.keynum, row.type)
        });

        sessionDetails.locks = mappedLockResults

        const fullInformixSession = new FullInformixSession(session, sessionDetails)

        return fullInformixSession;
    } catch (error) {
        // Log the error for debugging purposes
        console.error("Error fetching sessions from database:", error);

        // You can either rethrow the error or handle it gracefully
        throw new Error("Failed to retrieve sessions details from the database. Please try again later.");
    }
}

export async function getRecentSessions(connection: odbc.Connection) {
    try {
        await connection.query(`SET ISOLATION TO DIRTY READ;`);
        const result: odbc.Result<any> = await connection.query(`
            SELECT
                s.sid sid,
                s.pid pid,
                s.username uname,
                s.feprogram application,
                s.connected connectedtime,
                s.hostname hostname,
                t.tid tid,
                t.statedesc state,
                t.cpu_time cpu,
                t.last_run_time lastrun,
                r.upf_bufreads bufferreads,
                r.upf_bufwrites bufferwrites,
                p.po_usedamt usedmemory,
                p.po_freeamt freememory,
                q.sqs_dbname dbname,
                q.sqs_iso isomode,
                q.sqs_lockmode lockmode,
                q.sqs_statement sql,
                s.is_wlatch latchwait,
                s.is_wlock  lockwait,
                s.is_wbuff  bufferwait,
                s.is_wckpt  ckptwait,
                s.is_incrit crittx
            FROM
                syssessions s,
                systcblst t,
                sysrstcb r,
                syssqlstat q,
                syspoollst p
            WHERE
                t.tid = r.tid
                AND s.sid = r.sid
                AND s.sid = q.sqs_sessionid
                AND s.sid = p.po_sid
                AND CAST(s.sid AS CHAR(20)) = p.po_name
                AND t.last_run_time >= (DBINFO('utc_current') - 15 * 60)`);

        // Map the resulting rows to your custom InformixSession object
        const mappedResult: InformixSession[] = result.map((row) => {
            const sessionWaits = new InformixSessionWait(row.latchwait, row.lockwait, row.bufferwait, row.ckptwait, row.crittx)

            return new InformixSession(row.sid, row.pid, row.uname, 
                row.application, row.state, "SELECT", row.cpu, row.usedmemory, row.freememory,
                parseInt(row.bufferreads), parseInt(row.bufferwrites), row.dbname, row.hostname, row.sql,
                row.isomode, row.lockmode, row.tid, row.lastrun, row.connectedtime, sessionWaits
            )
        });
        return mappedResult;
    } catch (error) {
        // Log the error for debugging purposes
        console.error("Error fetching recent sessions from database:", error);

        // You can either rethrow the error or handle it gracefully
        throw new Error("Failed to retrieve recent sessions from the database. Please try again later.");
    }
}