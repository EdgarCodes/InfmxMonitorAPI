export class InformixStatus {
    mode: string;
    bootTime: Date;
    clockTime: Date;
    uptime: number;

  constructor(mode: string, bootTime: Date, clockTime: Date) {
    this.mode = this.getFullMode(mode);
    this.bootTime = bootTime;
    this.clockTime = clockTime;
    this.uptime = this.calculateUptime(bootTime, clockTime);
  }

  private getFullMode(mode: string): string{
    let fullMode = ""
    switch (mode) {
        case "-1":
            fullMode = "Failed Initialization"
            break;
        case "1":
            fullMode = "Quiescent"
            break;
        case "2":
            fullMode = "Recovery"
            break;
        case "3":
            fullMode = "Backup"
            break;
        case "4":
            fullMode = "Shutdown"
            break;
        case "5":
            fullMode = "Online"
            break;
        case "6":
            fullMode = "Abort"
            break;
        case "7":
            fullMode = "Single-User"
            break;
        case "255":
            fullMode = "Offline"
            break;
        default:
            fullMode = "Unknown"
            break;
    }

    return fullMode
  }

  private calculateUptime(bootTime: Date, clockTime: Date): number {
    return clockTime.getTime() - bootTime.getTime();
  }

  getUptimeAsString(): string {
    const uptimeInSeconds = Math.floor(this.uptime / 1000);
    const hours = Math.floor(uptimeInSeconds / 3600);
    const minutes = Math.floor((uptimeInSeconds % 3600) / 60);
    const seconds = uptimeInSeconds % 60;

    return `${hours}h ${minutes}m ${seconds}s`;
  }

  toJSON(): string {
    return JSON.stringify({
      mode: this.mode,
      bootTime: this.bootTime.toISOString(), // Convert Date to ISO string
      clockTime: this.clockTime.toISOString(), // Convert Date to ISO string
      uptime: this.getUptimeAsString()
    });
  }
}

export class InformixSession {
    sessionID: string;
    pid: number;
    user: string;
    application: string;
    connectionState: string;
    operation: string;
    cpu: number;
    memory: number;
    bufferReads: number;
    bufferWrites: number;
    database: string;
    hostname: string;
    sql: string

    constructor(sessionID: string, pid: number, user: string, application: string,
        connectionState: string, operation: string, cpu: number, memory: number,
        bufferReads: number, bufferWrites: number, database: string, hostname: string, sql: string
    ) {
        this.sessionID = sessionID;
        this.pid = pid;
        this.user = user.trim();
        this.application = application.trim() === '' ? 'N/A': application.trim();
        this.connectionState = connectionState.trim();
        this.operation = operation;
        this.cpu = cpu;
        this.memory = Number(memory);
        this.bufferReads = bufferReads;
        this.bufferWrites = bufferWrites;
        this.database = database.trim();
        this.hostname = hostname.trim() === '' ? 'N/A': hostname.trim()
        this.sql = sql.split('\n').map((line: string) => line.trim() === '-' ? 'N/A' : line.trim()).join(' ')
    }
}