import { timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";
import { requiredEnv } from "@/lib/env";

export function readAdminPassword(request: NextRequest) {
  return request.headers.get("x-admin-password");
}

export function isValidAdminPassword(candidate: unknown) {
  if (typeof candidate !== "string" || candidate.length === 0) {
    return false;
  }

  const expected = requiredEnv("ADMIN_PASSWORD");
  const candidateBuffer = Buffer.from(candidate);
  const expectedBuffer = Buffer.from(expected);

  if (candidateBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(candidateBuffer, expectedBuffer);
}
