import { prisma } from "../lib/prisma";

export type GraphQLContext = {
  prisma: typeof prisma;
};