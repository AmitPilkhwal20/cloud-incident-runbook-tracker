import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';

/**
 * Middleware factory verifying that a route parameter is a valid MongoDB ObjectId.
 */
export function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(new AppError(`Invalid ${paramName}: "${value}"`, 400, 'INVALID_ID'));
    }
    return next();
  };
}
