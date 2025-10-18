import { exec } from "child_process";
import { promisify } from "util";
import * as fs from 'fs';

const execPromise = promisify(exec); // Promisify exec for convenience

export class CommandResult {
  stdout: string;
  stderr: string;
  retcode: number;

  constructor(stdout: string, stderr: string, retcode: number) {
    this.stdout = stdout;
    this.stderr = stderr;
    this.retcode = retcode;
  }
}

async function executeCommand(command: string): Promise<CommandResult> {
  try {
    const { stdout, stderr } = await execPromise(command);
    return new CommandResult(stdout, stderr, 0);
  } catch (error: any) {
    const stdout = error.stdout || "";
    const stderr = error.stderr || "";
    const retcode = error.code || 1;

    return new CommandResult(stdout, stderr, retcode);
  }
}

export async function executeSSHCommand(server: string, command: string): Promise<CommandResult> {
    const password = fs.readFileSync('/etc/secrets/app/informix', 'utf8');
    let parsedInformix = JSON.parse(password);
    command = `sshpass -p '${parsedInformix.password.trim()}' ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null  informix@${server} "${command}"`
    return executeCommand(command)
}