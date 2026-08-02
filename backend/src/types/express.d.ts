import type { AuthenticatedUser } from './index.js';

declare global {
  namespace Express {
    interface Request {
      /** Populated by the `authenticate` middleware. */
      user?: AuthenticatedUser;
    }
  }
}

export {};
