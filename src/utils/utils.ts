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
      return "dsinfmx"
    }
    else {
      return "cerr600282_dr"
    }
}