import { describe, expect, mock, test } from "bun:test";
// import { GraphQLError } from "graphql";

import { resolvers } from "../../src/graphql/resolvers";

describe("Document resolvers", () => {
  test("rejects an empty title", async () => {
    const context = {
      prisma: {
        collection: {
          findUnique: mock(),
        },
      },
    } as never;

    const promise = resolvers.Mutation.createDocument(
      null,
      {
        title: "   ",
        content: "Some content",
        tags: [],
        collectionId: "collection-id",
      },
      context,
    );

    await expect(promise).rejects.toThrow(
      "Document title cannot be empty",
    );
  });

  test("rejects empty content", async () => {
    const context = {
      prisma: {
        collection: {
          findUnique: mock(),
        },
      },
    } as never;

    const promise = resolvers.Mutation.createDocument(
      null,
      {
        title: "Test document",
        content: "   ",
        tags: [],
        collectionId: "collection-id",
      },
      context,
    );

    await expect(promise).rejects.toThrow(
      "Document content cannot be empty",
    );
  });

  test("rejects when collection does not exist", async () => {
    const context = {
      prisma: {
        collection: {
          findUnique: mock().mockResolvedValue(null),
        },
      },
    } as never;

    const promise = resolvers.Mutation.createDocument(
      null,
      {
        title: "Test document",
        content: "Some content",
        tags: ["test"],
        collectionId: "missing-collection",
      },
      context,
    );

    await expect(promise).rejects.toThrow("Collection not found");
  });

  test("creates a document successfully", async () => {
    const createdDocument = {
      id: "document-id",
      title: "Test document",
      content: "Some content",
      tags: ["test"],
      collectionId: "collection-id",
      isArchived: false,
      createdAt: new Date(),
    };

    const create = mock().mockResolvedValue(createdDocument);

    const context = {
      prisma: {
        collection: {
          findUnique: mock().mockResolvedValue({
            id: "collection-id",
          }),
        },
        document: {
          create,
        },
      },
    } as never;

    const result = await resolvers.Mutation.createDocument(
      null,
      {
        title: " Test document ",
        content: " Some content ",
        tags: ["test"],
        collectionId: "collection-id",
      },
      context,
    );

    expect(result).toEqual(createdDocument);

    expect(create).toHaveBeenCalledWith({
      data: {
        title: "Test document",
        content: "Some content",
        tags: ["test"],
        collectionId: "collection-id",
      },
    });
  });
test("updates a document", async () => {
  const updatedDocument = {
    id: "document-id",
    title: "Updated title",
    content: "Updated content",
    tags: ["updated"],
    collectionId: "collection-id",
    isArchived: true,
    createdAt: new Date(),
  };

  const update = mock().mockResolvedValue(updatedDocument);

  const context = {
    prisma: {
      document: {
        findUnique: mock().mockResolvedValue({
          id: "document-id",
        }),
        update,
      },
    },
  } as never;

  const result = await resolvers.Mutation.updateDocument(
    null,
    {
      id: "document-id",
      title: " Updated title ",
      content: " Updated content ",
      tags: ["updated"],
      isArchived: true,
    },
    context,
  );

  expect(result).toEqual(updatedDocument);

  expect(update).toHaveBeenCalledWith({
    where: {
      id: "document-id",
    },
    data: {
      title: "Updated title",
      content: "Updated content",
      tags: ["updated"],
      isArchived: true,
    },
  });
});

test("rejects updating a missing document", async () => {
  const context = {
    prisma: {
      document: {
        findUnique: mock().mockResolvedValue(null),
      },
    },
  } as never;

  const promise = resolvers.Mutation.updateDocument(
    null,
    {
      id: "missing-document",
      title: "Updated",
    },
    context,
  );

  await expect(promise).rejects.toThrow("Document not found");
});

test("deletes a document", async () => {
  const deleteDocument = mock().mockResolvedValue({});

  const context = {
    prisma: {
      document: {
        findUnique: mock().mockResolvedValue({
          id: "document-id",
        }),
        delete: deleteDocument,
      },
    },
  } as never;

  const result = await resolvers.Mutation.deleteDocument(
    null,
    {
      id: "document-id",
    },
    context,
  );

  expect(result).toBe(true);

  expect(deleteDocument).toHaveBeenCalledWith({
    where: {
      id: "document-id",
    },
  });
});

test("moves a document to another collection", async () => {
  const movedDocument = {
    id: "document-id",
    title: "Test document",
    content: "Some content",
    tags: [],
    collectionId: "new-collection",
    isArchived: false,
    createdAt: new Date(),
  };

  const update = mock().mockResolvedValue(movedDocument);

  const context = {
    prisma: {
      document: {
        findUnique: mock().mockResolvedValue({
          id: "document-id",
        }),
        update,
      },
      collection: {
        findUnique: mock().mockResolvedValue({
          id: "new-collection",
        }),
      },
    },
  } as never;

  const result = await resolvers.Mutation.moveDocument(
    null,
    {
      id: "document-id",
      collectionId: "new-collection",
    },
    context,
  );

  expect(result).toEqual(movedDocument);

  expect(update).toHaveBeenCalledWith({
    where: {
      id: "document-id",
    },
    data: {
      collectionId: "new-collection",
    },
  });
});

});