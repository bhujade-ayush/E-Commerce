/**
 * An error that carries an HTTP status code and a message that is safe to show to users.
 * Throw it from any route; the error handler turns it into a JSON reply.
 *
 *   throw new HttpError(404, 'Order not found.');
 */
export class HttpError extends Error {
  constructor(status, message, details = undefined) {
    super(message);
    this.status = status;
    this.details = details; // e.g. { fields: { email: 'Enter a valid email.' } }
  }
}
