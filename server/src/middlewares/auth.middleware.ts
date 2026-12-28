
import type { Request, Response, NextFunction } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "../config/env";

const configuredUrl = env.CLIENT_URL
  .split(",")
  .map((origin) => origin.trim())
  .find(Boolean);

if (!configuredUrl) {
  throw new Error("CLIENT_URL is missing.");
}

const authBaseUrl: string = new URL(configuredUrl).origin;

const jwks = createRemoteJWKSet(
  new URL("/api/auth/jwks", authBaseUrl),
);

export interface AuthContext {
  userId: string;
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return;
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    res.status(401).json({
      success: false,
      message: "Authentication token is missing.",
    });
    return;
  }

  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: authBaseUrl,
      audience: authBaseUrl,
    });

    if (!payload.sub) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
      return;
    }

    res.locals.auth = {
      userId: payload.sub,
    } satisfies AuthContext;

    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }
}
