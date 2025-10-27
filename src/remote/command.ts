import { exec } from "child_process";
import { promisify } from "util";
import * as fs from 'fs';
import { stdout } from "process";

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
  command = `ssh -i /etc/secrets/app/id_rsa -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o PasswordAuthentication=no -o \
  GSSAPIAuthentication=no -o ConnectTimeout=3 -o PreferredAuthentications=publickey -T  informix@${server} "${command}"`
  return executeCommand(command)
}

export async function onstatCommand(server:string , command: string[]): Promise<string> {
  // TODO add different environment sources
  const cmd = "source /home/informix/env/data_environment; /usr/informix/bin/onstat " + command.join(" ")
  const result = await executeSSHCommand(server, cmd)

  return result.stdout
}