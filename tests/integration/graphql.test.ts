import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { yoga } from "../../src/app";
import { prisma } from "../../src/lib/prisma";

describe("GraphQL integration", () => {
  let collectionId: string;

  beforeAll(async () => {
    const collection = await prisma.collection.create({
      data: {
        name: "Integration Test Collection",
        slug: `integration-test-${Date.now()}`,
      },
    });

    collectionId = collection.id;
  });

  afterAll(async () => {
    await prisma.collection.delete({
      where: {
        id: collectionId,
      },
    });

    await prisma.$disconnect();
  });

  test("creates and fetches a document through GraphQL", async () => {
    const createResponse = await yoga.fetch(
      "http://localhost:4000/graphql",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: `
            mutation CreateDocument(
              $title: String!
              $content: String!
              $collectionId: ID!
            ) {
              createDocument(
                title: $title
                content: $content
                collectionId: $collectionId
              ) {
                id
                title
                content
                collectionId
              }
            }
          `,
          variables: {
            title: "Integration Test Document",
            content: "Created through the real GraphQL stack.",
            collectionId,
          },
        }),
      },
    );

    expect(createResponse.status).toBe(200);

    const createBody = (await createResponse.json()) as {
      data?: {
        createDocument?: {
          id: string;
          title: string;
          content: string;
          collectionId: string;
        };
      };
      errors?: unknown[];
    };

    expect(createBody.errors).toBeUndefined();
    expect(createBody.data?.createDocument?.title).toBe(
      "Integration Test Document",
    );
    expect(createBody.data?.createDocument?.collectionId).toBe(
      collectionId,
    );

    const queryResponse = await yoga.fetch(
      "http://localhost:4000/graphql",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: `
            query Documents($collectionId: ID!) {
              documents(collectionId: $collectionId) {
                items {
                  id
                  title
                  content
                  collectionId
                }
              }
            }
          `,
          variables: {
            collectionId,
          },
        }),
      },
    );

    expect(queryResponse.status).toBe(200);

    const queryBody = (await queryResponse.json()) as {
      data?: {
        documents?: {
          items: Array<{
            id: string;
            title: string;
            content: string;
            collectionId: string;
          }>;
        };
      };
      errors?: unknown[];
    };

    expect(queryBody.errors).toBeUndefined();
    expect(queryBody.data?.documents?.items).toHaveLength(1);
    expect(queryBody.data?.documents?.items[0]?.title).toBe(
      "Integration Test Document",
    );
  });
});