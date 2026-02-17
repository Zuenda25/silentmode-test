/**
 * Standardized API response envelope.
 *
 * Every response follows the shape:
 *   { success: boolean, message: string, data: object | null }
 */

export function success(res, message, data = null, statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export function error(res, message, statusCode = 500, data = null) {
  return res.status(statusCode).json({
    success: false,
    message,
    data,
  });
}
