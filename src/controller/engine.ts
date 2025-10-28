import odbc from "odbc";
import { InformixStatus } from "../models/informix";

export async function getServerStatus(connection: odbc.Connection, ): Promise<InformixStatus> {
    const result:odbc.Result<any> = await connection.query(`
        SELECT
            shm.sh_mode,
            shm.sh_boottime,
            shm.sh_curtime,
            lg.backed_up,
            lg.need_backup,
            ck.clock_time     AS last_ckpt_clock_time
        FROM
            (SELECT FIRST 1 sh_mode, sh_boottime, sh_curtime
                FROM sysmaster:sysshmvals) AS shm
        CROSS JOIN
            (SELECT
                SUM(CASE WHEN is_backed_up = 1 THEN 1 ELSE 0 END) AS backed_up,
                SUM(CASE WHEN is_backed_up = 0 THEN 1 ELSE 0 END) AS need_backup
        FROM sysmaster:syslogs) AS lg
            CROSS JOIN
            (SELECT FIRST 1 clock_time
                FROM sysmaster:syscheckpoint
                ORDER BY clock_time DESC) AS ck;`)
    // Since these only return 1 each, we use cross join to "stich" together queries in one call

    const mappedResult:InformixStatus[] = result.map((row) => {
        return new InformixStatus(String(row.sh_mode), new Date(row.sh_boottime * 1000), new Date(row.sh_curtime * 1000),
        new Date(row.last_ckpt_clock_time * 1000), row.backed_up, row.need_backup)
    });
    
    return mappedResult[0];
} 