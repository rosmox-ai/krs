import "server-only";

import { createJsonRepository } from "@/lib/db/json-repository";

import { userSchema, type User } from "./schema";

const repo = createJsonRepository<User>("users", userSchema, "usr");

export const userRepository = {
  ...repo,
  findByPhone(phone: string) {
    return repo.findFirst({ phone });
  },
};
