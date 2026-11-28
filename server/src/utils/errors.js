class AppError extends Error {
  constructor(statusCode, message, errors = []) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

module.exports = {
  AppError,
};

