import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error(err);
  sendError(res, 'INTERNAL_ERROR', 'An unexpected error occurred', 500);
}

export function notFound(_req: Request, res: Response): void {
  sendError(res, 'NOT_FOUND', 'The requested resource was not found', 404);
}
