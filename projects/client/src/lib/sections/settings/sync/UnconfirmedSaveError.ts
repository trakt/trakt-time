export class UnconfirmedSaveError extends Error {
  constructor(cause: unknown) {
    super('The connection dropped and the save could not be confirmed', {
      cause,
    });
    this.name = 'UnconfirmedSaveError';
  }
}
