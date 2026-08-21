import { createSchema, createYoga } from "graphql-yoga";
import { readFileSync } from "node:fs";

import { resolvers } from "./graphql/resolvers";
import { prisma } from "./lib/prisma";

const typeDefs = readFileSync(
  new URL("./graphql/schema.graphql", import.meta.url),
  "utf-8",
);

const schema = createSchema({
  typeDefs,
  resolvers,
});

export const yoga = createYoga({
  schema,
  context: {
    prisma,
  },
});