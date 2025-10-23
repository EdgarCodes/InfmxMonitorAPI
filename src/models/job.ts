export class Job {
  action: string; // Action job will take
  details?: { [key: string]: any }; // Any addition data required by action

  static fromJSON(jsonData:any) {
    // Mesage will be in specific format
    return new Job(jsonData.action, jsonData.details);
  }

  constructor(action: string, details: object) {
    this.action = action;
    this.details = details;
  }
}