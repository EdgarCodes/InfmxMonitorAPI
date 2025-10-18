import odbc from "odbc";
import { InformixStatus } from "../models/informix";

export async function getServerStatus(connection: odbc.Connection, ): Promise<InformixStatus> {
    const result:odbc.Result<any> = await connection.query("SELECT sh.sh_mode, sh.sh_boottime, sh.sh_curtime FROM sysmaster:sysshmvals sh")

    const mappedResult:InformixStatus[] = result.map((row) => {
        return new InformixStatus(String(row.sh_mode), new Date(row.sh_boottime * 1000), new Date(row.sh_curtime * 1000))
    });
    
    return mappedResult[0];
} 