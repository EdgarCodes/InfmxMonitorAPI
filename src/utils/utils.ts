import odbc from "odbc";
import { InformixStatus } from "../models/informix";

export async function getServerStatus(connection: odbc.Connection, ): Promise<InformixStatus> {
    const result:odbc.Result<any> = await connection.query("SELECT sh.sh_mode, sh.sh_boottime, sh.sh_curtime FROM sysmaster:sysshmvals sh")

    const mappedResult:InformixStatus[] = result.map((row) => {
        return new InformixStatus(String(row.sh_mode), new Date(row.sh_boottime * 1000), new Date(row.sh_curtime * 1000))
    });
    
    return mappedResult[0];
} 

export const getBu = (server: string): string => {
    const isp_pattern = /^isp\.s\d{5}\.[a-zA-Z]{2}\.wal-mart\.com$/i;
    const rxp_pattern =  /^rxp\.s\d{5}\.[a-zA-Z]{2}\.wal-mart\.com$/i;
    const rxd_pattern =  /^rxd\.s\d{5}\.[a-zA-Z]{2}\.wal-mart\.com$/i;
    const dc_a_pattern = /^[a-zA-Z]{2}\d{5}s5000d0a\.s\d{5}\.[a-zA-Z]{2}\.wal-mart\.com$/i;
    const dc_b_pattern = /^[a-zA-Z]{2}\d{5}s5000d0b\.s\d{5}\.[a-zA-Z]{2}\.wal-mart\.com$/i;
    const dc_infmx_pattern = /^dsinfmx\.s\d{5}\.[a-zA-Z]{2}\.wal-mart\.com$/i;
    const dc_infmxro_pattern = /^dsinfmxro\.s\d{5}\.[a-zA-Z]{2}\.wal-mart\.com$/i;

    if(isp_pattern.test(server)){ 
      return "isp" 
    }
    else if (rxp_pattern.test(server)) { 
      return "rxp"
    }
    else if (rxd_pattern.test(server)) { 
      return "rxd"
    }
    else if (dc_a_pattern.test(server) || dc_b_pattern.test(server) || dc_infmx_pattern.test(server) || dc_infmxro_pattern.test(server)) { 
      return "dc"
    }
    else {
      return "ho"
    }
}