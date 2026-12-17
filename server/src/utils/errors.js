export class AppError extends Error {
  constructor(statusCode, message, fields = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.fields = fields;
  }
}

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
