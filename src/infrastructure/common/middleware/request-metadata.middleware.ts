import { Injectable, NestMiddleware } from "@nestjs/common";
import { Request, Response, NextFunction } from "express";

@Injectable()
export class RequestMetadataMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction): void {
    req.metadata = {
      ip_address: req.ip,
      device_info: req.headers["user-agent"],
    };
    next();
  }
}

declare global {
  namespace Express {
    interface Request {
      metadata?: {
        ip_address?: string;
        device_info?: string;
      };
    }
  }
}
