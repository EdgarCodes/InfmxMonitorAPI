import odbc from "odbc";
import { InformixTableLockSummary } from "../models/informix";

export async function getTableLockSummary(connection: odbc.Connection, orderBy: string) { 
    let orderByClause:string = "xcount"
    switch (orderBy) {
        case "xcount":
            orderByClause = "xcount"
            break;
        case "ixcount": 
            orderByClause = "ixcount"
            break;
        case "slocks": 
            orderByClause = "scount"
            break;
        case "islocks": 
            orderByClause = "iscount"
            break;
    }

    try {
        await connection.query(`SET ISOLATION TO DIRTY READ;`);
        const result: odbc.Result<any> = await connection.query(`
            SELECT
                dbsname,
                tabname,
                COUNT(*) AS totallocks,
                SUM(CASE WHEN type = 'X' THEN 1 ELSE 0 END) AS xcount,
                SUM(CASE WHEN type = 'S' THEN 1 ELSE 0 END) AS scount,
                SUM(CASE WHEN type = 'IS' THEN 1 ELSE 0 END) AS iscount,
                SUM(CASE WHEN type = 'IX' THEN 1 ELSE 0 END) AS ixcount
            FROM
                sysmaster:syslocks
            GROUP BY
                dbsname,
                tabname
            ORDER BY
                ${orderByClause} desc;`);

        // Map the resulting rows to your custom InformixLock object
        const mappedResult: InformixTableLockSummary[] = result.map((row) => {
            const lockSummaries = new InformixTableLockSummary(row.dbsname, row.tabname, row.totallocks, row.xcount, row.scount, row.iscount, row.ixcount)
            return lockSummaries
        });

        return mappedResult;
    } catch (error) {
        // Log the error for debugging purposes
        console.error("Error fetching locks from database:", error);

        // You can either rethrow the error or handle it gracefully
        throw new Error("Failed to retrieve locks from the database. Please try again later.");
    }
}