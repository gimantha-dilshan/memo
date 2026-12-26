export class DriveError extends Error {
  constructor(
    readonly status: number,
    readonly reason: string,
    message: string,
  ) {
    super(message);
    this.name = "DriveError";
  }
}

/** Google access is missing or was not granted. The user must reconnect. */
export class DriveAuthError extends Error {
  constructor(message = "Google Drive is not connected") {
    super(message);
    this.name = "DriveAuthError";
  }
}
