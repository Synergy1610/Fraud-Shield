/** The AI service could not be reached, was not configured, or rejected the request. */
export class AiUnavailableError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "AiUnavailableError";
  }
}

/** The AI responded, but the response was not a usable report. */
export class AiInvalidResponseError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "AiInvalidResponseError";
  }
}
