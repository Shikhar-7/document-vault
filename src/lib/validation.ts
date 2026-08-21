import { GraphQLError } from "graphql";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validateSlug(slug: string): string {
  const value = slug.trim();

  if (!slugPattern.test(value)) {
    throw new GraphQLError(
      "Invalid slug. Use lowercase letters, numbers, and hyphens only.",
      {
        extensions: {
          code: "BAD_USER_INPUT",
        },
      },
    );
  }

  return value;
}

export function validateTitle(title: string): string {
  const value = title.trim();

  if (!value) {
    throw new GraphQLError("Document title cannot be empty", {
      extensions: {
        code: "BAD_USER_INPUT",
      },
    });
  }

  return value;
}

export function validateContent(content: string): string {
  const value = content.trim();

  if (!value) {
    throw new GraphQLError("Document content cannot be empty", {
      extensions: {
        code: "BAD_USER_INPUT",
      },
    });
  }

  return value;
}