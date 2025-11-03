export class InformixStatus {
    mode: string;
    bootTime: Date;
    clockTime: Date;
    latestCheckpoint: Date;
    uptime: number;
    llBackedUp: number;
    llNotBackedUp: number;
    llTotal: number;

  constructor(mode: string, bootTime: Date, clockTime: Date, latestCheckpoint: Date, llBackedUp: number, llNotBackedUp: number) {
    this.mode = this.getFullMode(mode);
    this.bootTime = bootTime;
    this.clockTime = clockTime;
    this.uptime = this.calculateUptime(bootTime, clockTime);
    this.latestCheckpoint = latestCheckpoint;
    this.llBackedUp = llBackedUp;
    this.llNotBackedUp = llNotBackedUp;
    this.llTotal = llBackedUp + llNotBackedUp;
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
      uptime: this.getUptimeAsString(),
      latestCheckpoint: this.latestCheckpoint.toUTCString(),
      llBackedUp: this.llBackedUp,
      llNotBackedUp: this.llNotBackedUp,
      llTotal: this.llTotal
    });
  }
}

export class InformixSessionOverview {
    sessionID: string;
    pid: number;
    user: string;
    application: string;
    connectionState: string;
    operation: string;
    cpu: number;
    memory: number;
    freeMemory: number;
    totalMemory: number;
    bufferReads: number;
    bufferWrites: number;
    hostname: string;
    threadID: string;
    lockReqs: number;
    locksHeld: number;

    constructor(sessionID: string, pid: number, user: string, application: string,
        connectionState: string, operation: string, cpu: number, memory: number, totalMemory: number,
        bufferReads: number, bufferWrites: number, hostname: string, threadID: string, lockReqs: number, locksHeld: number
    ) {
        this.sessionID = sessionID;
        this.pid = pid;
        this.user = user.trim();
        this.application = application.trim() === '' ? 'N/A': application.trim();
        this.connectionState = connectionState.trim();
        this.operation = operation;
        this.cpu = cpu;
        this.memory = Number(memory);
        this.totalMemory = Number(totalMemory);        
        this.freeMemory = Number(totalMemory - memory);
        this.bufferReads = bufferReads;
        this.bufferWrites = bufferWrites;
        this.hostname = hostname.trim() === '' ? 'N/A': hostname.trim();
        this.threadID = threadID;
        this.lockReqs = Number(lockReqs);
        this.locksHeld = locksHeld;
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
    freeMemory: number;
    totalMemory: number;
    bufferReads: number;
    bufferWrites: number;
    database: string;
    hostname: string;
    sql: string;
    isolation: string;
    lockMode: string;
    threadID: string;
    lastRun: string;
    connectedTime: string;
    sessionWaits: InformixSessionWait

    constructor(sessionID: string, pid: number, user: string, application: string,
        connectionState: string, operation: string, cpu: number, memory: number, freeMemory: number,
        bufferReads: number, bufferWrites: number, database: string, hostname: string, sql: string,
        isolation: number, lockMode: number, threadID: string, lastRun: number, connectedTime: number, sessionWaits: InformixSessionWait
    ) {
        this.sessionID = sessionID;
        this.pid = pid;
        this.user = user.trim();
        this.application = application.trim() === '' ? 'N/A': application.trim();
        this.connectionState = connectionState.trim();
        this.operation = operation;
        this.cpu = cpu;
        this.memory = Number(memory);
        this.freeMemory = Number(freeMemory);
        this.totalMemory = Number(memory + freeMemory);
        this.bufferReads = bufferReads;
        this.bufferWrites = bufferWrites;
        this.database = database.trim();
        this.hostname = hostname.trim() === '' ? 'N/A': hostname.trim();
        this.sql = sql.split('\n').map((line: string) => line.trim() === '-' ? 'N/A' : line.trim()).join(' ');
        this.isolation = this.getIsolationType(isolation);
        this.lockMode = this.getLockMode(lockMode);
        this.threadID = threadID;
        this.lastRun = new Date(lastRun * 1000).toUTCString();
        this.connectedTime = new Date(connectedTime * 1000).toUTCString();
        this.sessionWaits = sessionWaits
    }

    getIsolationType(isoMode:number): string {
      let isolation = "-"
      switch (isoMode) {
        case 1:
            isolation = "DR"
            break;
        case 2:
            isolation = "CR"
            break;
        default:
            isolation = "-"
            break;
      }

      return isolation
    }

    getLockMode(lockMode:number): string {
      if(lockMode == 0){ 
        return "No Wait"
      }
      else {
        return "Lock Wait " + lockMode
      }
    }
}

export class InformixSessionWait {
    latchWait: boolean
    lockWait: boolean
    bufferWait: boolean
    ckptWait: boolean
    criticalTx: boolean

    constructor(
    latchWait: number,
    lockWait: number,
    bufferWait: number,
    ckptWait: number,
    criticalTx: number
    ) {
        this.latchWait = this.getBooleanValue(latchWait);
        this.lockWait = this.getBooleanValue(lockWait);
        this.bufferWait = this.getBooleanValue(bufferWait);
        this.ckptWait = this.getBooleanValue(ckptWait);
        this.criticalTx = this.getBooleanValue(criticalTx);
    }

    getBooleanValue(val: number): boolean {
      if(val == 0) {
        return false
      }
      else if(val == 1){
        return true
      }
      return false
    }
}

export class InformixLock{
    database: string
    tabName: string
    rowidlk: number
    keynum: number
    type: string

    constructor(database: string, tabName: string, rowID: number, keynum: number, type: string){
      this.database = database.trim();
      this.tabName = tabName.trim();
      this.rowidlk = rowID;
      this.keynum = keynum;
      this.type = this.getLockType(type)
    }

    getLockType(type: string): string {
      let lockType = ""

      switch (type) {
        case "B":
            lockType = "Byte Lock"
            break;
        case "IS":
            lockType = "Intent Shared Lock"
            break;
        case "S":
            lockType = "Shared Lock"
            break;
        case "U":
            lockType = "Update Lock"
            break;
        case "IX":
            lockType = "Intent Exclusive Lock"
            break;
        case "SIX":
            lockType = "Shared Intent Exclusive"
            break;
        case "X":
            lockType = "Exclusive Lock"
            break;
        case "XR":
            lockType = "Repeatable Read Exclusive"
            break;
        default:
            lockType = "Unknown"
            break;
      }

      return lockType
    }
}


export class InformixSessionDetails {
    sessionID: string;
    lockReqs: number;
    locksHeld: number;
    lockWaits: number;
    isReads: number;
    isWrites: number;
    pageReads: number;
    pageWrites: number;
    seqscans: number;
    locks: InformixLock[]

    constructor(
    sessionID: string,
    lockReqs: number,
    locksHeld: number,
    lockWaits: number,
    isReads: number,
    isWrites: number,
    pageReads: number,
    pageWrites: number,
    seqscans: number,
    locks: InformixLock[]
    ) {
        this.sessionID = sessionID;
        this.lockReqs = lockReqs;
        this.locksHeld = locksHeld;
        this.lockWaits = lockWaits;
        this.isReads = isReads;
        this.isWrites = isWrites;
        this.pageReads = pageReads;
        this.pageWrites = pageWrites;
        this.seqscans = seqscans;
        this.locks = locks;
    }
}


export class FullInformixSession {
  session: InformixSession
  sessionDetails: InformixSessionDetails

  constructor(session: InformixSession, sessionDetails: InformixSessionDetails,) {
      this.session = session;
      this.sessionDetails = sessionDetails
  }
}


export class InformixTableLockSummary { 
    database: string
    tabName: string
    totalLocks: number
    xLocks: number
    sLocks: number
    isLocks: number
    ixLocks: number

  constructor(
    database: string,
    tabName: string,
    totalLocks: number,
    xLocks: number,
    sLocks: number,
    isLocks: number,
    ixLocks: number
  ) {
    this.database = database.trim();
    this.tabName = tabName.trim();
    this.totalLocks = totalLocks;
    this.xLocks = xLocks;
    this.sLocks = sLocks;
    this.isLocks = isLocks;
    this.ixLocks = ixLocks;
  }
}