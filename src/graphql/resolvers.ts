import { GraphQLError, GraphQLScalarType, Kind } from "graphql";
import type { GraphQLContext } from "./context";
import {
  validateContent,
  validateSlug,
  validateTitle,
} from "../lib/validation";
// const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const dateTimeScalar = new GraphQLScalarType({
  name: "DateTime",

  serialize(value: unknown): string {
    if (value instanceof Date) {
      return value.toISOString();
    }

    if (typeof value === "string") {
      return new Date(value).toISOString();
    }

    throw new GraphQLError("Invalid DateTime value");
  },

  parseValue(value: unknown): Date {
    if (typeof value !== "string") {
      throw new GraphQLError("DateTime must be a string");
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new GraphQLError("Invalid DateTime");
    }

    return date;
  },

  parseLiteral(ast): Date {
    if (ast.kind !== Kind.STRING) {
      throw new GraphQLError("DateTime must be a string");
    }

    const date = new Date(ast.value);

    if (Number.isNaN(date.getTime())) {
      throw new GraphQLError("Invalid DateTime");
    }

    return date;
  },
});

export const resolvers = {
  DateTime: dateTimeScalar,

  Query: {
  collections: async (
    _parent: unknown,
    _args: unknown,
    context: GraphQLContext,
  ) => {
    return context.prisma.collection.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });
  },

  collection: async (
    _parent: unknown,
    args: { id: string },
    context: GraphQLContext,
  ) => {
    return context.prisma.collection.findUnique({
      where: {
        id: args.id,
      },
    });
  },

  documents: async (
    _parent: unknown,
    args: {
      collectionId?: string | null;
      search?: string | null;
      isArchived?: boolean | null;
      take?: number | null;
      cursor?: string | null;
    },
    context: GraphQLContext,
  ) => {
    const take = args.take ?? 10;

    if (take < 1 || take > 50) {
      throw new GraphQLError("take must be between 1 and 50", {
        extensions: {
          code: "BAD_USER_INPUT",
        },
      });
    }

    const search = args.search?.trim();

    const documents = await context.prisma.document.findMany({
      where: {
        ...(args.collectionId
          ? {
              collectionId: args.collectionId,
            }
          : {}),

        ...(args.isArchived !== undefined && args.isArchived !== null
          ? {
              isArchived: args.isArchived,
            }
          : {}),

        ...(search
          ? {
              OR: [
                {
                  title: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
                {
                  content: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
              ],
            }
          : {}),
      },

      orderBy: {
        id: "desc",
      },

      take: take + 1,

      ...(args.cursor
        ? {
            cursor: {
              id: args.cursor,
            },
            skip: 1,
          }
        : {}),
    });

    const hasMore = documents.length > take;

    const items = hasMore ? documents.slice(0, take) : documents;

    const lastItem = items.at(-1);

const nextCursor = hasMore && lastItem ? lastItem.id : null;

    return {
      items,
      nextCursor,
      hasMore,
    };
  },
},
  Collection: {
    documents: async (
      parent: { id: string },
      _args: unknown,
      context: GraphQLContext,
    ) => {
      return context.prisma.document.findMany({
        where: {
          collectionId: parent.id,
        },
        orderBy: {
          createdAt: "desc",
        },
      });
    },
  },

  Mutation: {
createDocument: async (
  _parent: unknown,
  args: {
    title: string;
    content: string;
    tags?: string[] | null;
    collectionId: string;
  },
  context: GraphQLContext,
) => {
  const title = validateTitle(args.title);
  const content = validateContent(args.content);

  const collection = await context.prisma.collection.findUnique({
    where: {
      id: args.collectionId,
    },
  });

  if (!collection) {
    throw new GraphQLError("Collection not found", {
      extensions: {
        code: "NOT_FOUND",
      },
    });
  }

  return context.prisma.document.create({
    data: {
      title,
      content,
      tags: args.tags ?? [],
      collectionId: args.collectionId,
    },
  });
},
    updateDocument: async (
  _parent: unknown,
  args: {
    id: string;
    title?: string | null;
    content?: string | null;
    tags?: string[] | null;
    isArchived?: boolean | null;
  },
  context: GraphQLContext,
) => {
  const existingDocument = await context.prisma.document.findUnique({
    where: {
      id: args.id,
    },
  });

  if (!existingDocument) {
    throw new GraphQLError("Document not found", {
      extensions: {
        code: "NOT_FOUND",
      },
    });
  }

  const data: {
    title?: string;
    content?: string;
    tags?: string[];
    isArchived?: boolean;
  } = {};

  if (args.title !== undefined && args.title !== null) {
    const title = args.title.trim();

    if (!title) {
      throw new GraphQLError("Document title cannot be empty", {
        extensions: {
          code: "BAD_USER_INPUT",
        },
      });
    }

    data.title = title;
  }

  if (args.content !== undefined && args.content !== null) {
    const content = args.content.trim();

    if (!content) {
      throw new GraphQLError("Document content cannot be empty", {
        extensions: {
          code: "BAD_USER_INPUT",
        },
      });
    }

    data.content = content;
  }

  if (args.tags !== undefined && args.tags !== null) {
    data.tags = args.tags;
  }

  if (args.isArchived !== undefined && args.isArchived !== null) {
    data.isArchived = args.isArchived;
  }

  return context.prisma.document.update({
    where: {
      id: args.id,
    },
    data,
  });
},
deleteDocument: async (
  _parent: unknown,
  args: { id: string },
  context: GraphQLContext,
) => {
  const existingDocument = await context.prisma.document.findUnique({
    where: {
      id: args.id,
    },
  });

  if (!existingDocument) {
    throw new GraphQLError("Document not found", {
      extensions: {
        code: "NOT_FOUND",
      },
    });
  }

  await context.prisma.document.delete({
    where: {
      id: args.id,
    },
  });

  return true;
},
moveDocument: async (
  _parent: unknown,
  args: {
    id: string;
    collectionId: string;
  },
  context: GraphQLContext,
) => {
  const document = await context.prisma.document.findUnique({
    where: {
      id: args.id,
    },
  });

  if (!document) {
    throw new GraphQLError("Document not found", {
      extensions: {
        code: "NOT_FOUND",
      },
    });
  }

  const collection = await context.prisma.collection.findUnique({
    where: {
      id: args.collectionId,
    },
  });

  if (!collection) {
    throw new GraphQLError("Collection not found", {
      extensions: {
        code: "NOT_FOUND",
      },
    });
  }

  return context.prisma.document.update({
    where: {
      id: args.id,
    },
    data: {
      collectionId: args.collectionId,
    },
  });
},
  },
};