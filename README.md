# Document Vault

A small Document Vault backend API built with Bun, TypeScript, GraphQL Yoga, PostgreSQL, and Prisma.

## Demo

[Watch the 5–10 minute implementation walkthrough](https://drive.google.com/file/d/1PYLnja1D1cdWI3-DM2hffZlrDmPvAkhH/view?usp=sharing)

## Tech Stack

- Bun
- TypeScript
- GraphQL Yoga
- GraphQL schema-first
- PostgreSQL
- Prisma 7
- Docker Compose
- Bun Test

## Features

- Create and manage collections
- Create, update, and delete documents
- Move documents between collections
- Search documents by substring in title or content
- Filter documents by collection and archived state
- Cursor-based document pagination
- Fetch a collection with its nested documents
- Input validation with GraphQL errors
- Resolver unit tests
- PostgreSQL integration test

## Requirements

- Bun
- Docker Desktop

## Setup

Clone the repository and enter the project directory:

```bash
git clone https://github.com/Shikhar-7/document-vault.git
cd document-vault
```

Start PostgreSQL, install dependencies, generate Prisma Client, and start the API:

```bash
docker compose up -d && bun install && bun run gendb && bun run dev
```

The GraphQL API will be available at:

http://localhost:4000/graphql

## Database

PostgreSQL runs through Docker Compose.

All database schema changes must go through Prisma migrations.

Create and apply a migration:

```bash
bunx prisma migrate dev --name <migration-name>
```

Generate Prisma Client:

```bash
bun run gendb
```

## Testing

Run all tests:

```bash
bun test
```

Run TypeScript type checking:

```bash
bun run typecheck
```

The test suite contains resolver unit tests and an integration test that runs against the Dockerized PostgreSQL database.

## GraphQL API

### Queries

#### collections

Returns all collections with their nested documents.

```graphql
query {
  collections {
    id
    name
    slug
    createdAt
    documents {
      id
      title
    }
  }
}
```

#### collection(id)

Fetches a single collection with its nested documents.

```graphql
query {
  collection(id: "COLLECTION_ID") {
    id
    name
    slug
    createdAt
    documents {
      id
      title
      content
    }
  }
}
```

#### documents

Supports collection filtering, substring search, archived-state filtering, and cursor-based pagination.

```graphql
query {
  documents(
    collectionId: "COLLECTION_ID"
    search: "graphql"
    isArchived: false
    take: 10
  ) {
    items {
      id
      title
      content
      tags
      collectionId
      isArchived
      createdAt
    }
    nextCursor
    hasMore
  }
}
```

### Mutations

#### createCollection

Creates a collection with a unique, validated slug.

```graphql
mutation {
  createCollection(
    name: "Programming Documents"
    slug: "programming-documents"
  ) {
    id
    name
    slug
    createdAt
  }
}
```

#### createDocument

Creates a document inside an existing collection.

```graphql
mutation {
  createDocument(
    title: "GraphQL Notes"
    content: "Learning GraphQL Yoga with Prisma."
    tags: ["graphql", "backend", "prisma"]
    collectionId: "COLLECTION_ID"
  ) {
    id
    title
    content
    tags
    collectionId
    isArchived
    createdAt
  }
}
```

#### updateDocument

Updates document fields such as title, content, tags, and archived state.

```graphql
mutation {
  updateDocument(
    id: "DOCUMENT_ID"
    title: "Updated GraphQL Notes"
    isArchived: true
  ) {
    id
    title
    isArchived
  }
}
```

#### deleteDocument

Deletes a document.

```graphql
mutation {
  deleteDocument(id: "DOCUMENT_ID")
}
```

#### moveDocument

Moves a document to another collection.

```graphql
mutation {
  moveDocument(
    id: "DOCUMENT_ID"
    collectionId: "NEW_COLLECTION_ID"
  ) {
    id
    title
    collectionId
  }
}
```

## Pagination

The `documents` query uses cursor-based pagination.

First request:

```graphql
query {
  documents(take: 10) {
    items {
      id
      title
    }
    nextCursor
    hasMore
  }
}
```

Use the returned `nextCursor` for the next request:

```graphql
query {
  documents(
    take: 10
    cursor: "CURSOR"
  ) {
    items {
      id
      title
    }
    nextCursor
    hasMore
  }
}
```

The resolver fetches one additional record internally to determine whether another page exists.

## Validation and Error Handling

The API rejects:

- Empty document titles
- Empty document content
- Invalid collection slugs
- Missing collections
- Missing documents
- Invalid pagination limits

Validation failures are returned as GraphQL errors with appropriate error codes rather than unhandled server errors.

Examples:

- `BAD_USER_INPUT` for invalid input
- `NOT_FOUND` when a requested collection or document does not exist

## Database Design

The database contains two main models:

### Collection

- `id`
- `name`
- `slug`
- `createdAt`

### Document

- `id`
- `title`
- `content`
- `tags`
- `collectionId`
- `isArchived`
- `createdAt`

A collection has many documents, while each document belongs to one collection.

The collection slug is unique.

Document tags are stored as a PostgreSQL string array because the assignment only requires a list of strings and does not require independent tag querying.

Indexes are included for collection lookup, archived-state filtering, and document ordering.

## Design Decisions and Tradeoffs

### Schema-first GraphQL

The GraphQL contract is defined in `src/graphql/schema.graphql`, with resolver implementations kept separately. This makes the API contract explicit and keeps the implementation organized.

### Search

Document search uses case-insensitive substring matching on both title and content. Full-text search was intentionally not introduced because the assignment specifically asks for substring matching.

### Cursor pagination

The documents query uses cursor-based pagination rather than offset pagination. The document ID is used as the cursor because it is unique and stable.

### Validation

Input validation is kept separate in `src/lib/validation.ts` so validation rules can be reused by multiple resolvers and tested independently.

### Error handling

Expected client errors are converted into `GraphQLError` instances with explicit error codes rather than allowing database or validation exceptions to become generic 500 responses.

### Scope

Authentication, RBAC, permissions, GraphQL Federation, Redis, caching, and deployment are intentionally excluded because they are explicitly outside the assignment scope.

## Testing Strategy

The project contains two types of tests.

### Resolver unit tests

Unit tests mock Prisma and verify resolver behavior such as:

- Empty title rejection
- Empty content rejection
- Missing collection handling
- Document creation
- Document updates
- Missing document handling
- Document deletion
- Moving documents between collections

### Integration test

The integration test runs against the actual Dockerized PostgreSQL database and exercises the real GraphQL Yoga → resolver → Prisma → PostgreSQL flow.

Run the complete test suite with:

```bash
bun test
```

## Project Structure

```text
src/
├── app.ts
├── server.ts
├── graphql/
│   ├── schema.graphql
│   ├── resolvers.ts
│   └── context.ts
├── lib/
│   ├── prisma.ts
│   └── validation.ts
└── generated/
    └── prisma/

prisma/
├── schema.prisma
└── migrations/

tests/
├── resolvers/
└── integration/
```

## Scripts

```text
bun run dev        Start the development server
bun run start      Start the production server
bun run gendb      Generate Prisma Client
bun run migrate    Run Prisma migrations
bun run typecheck  Run TypeScript type checking
bun test           Run the test suite
bun run sanity     Run type checking and tests
```

## Future Extensions

If this system were extended beyond the assignment, I would consider:

- Authentication and authorization
- Audit logging
- Object storage for actual document files
- Full-text search
- Additional indexes based on production query patterns
- More advanced cursor strategies for large datasets
- Observability and structured logging

These are intentionally not implemented because they are outside the requested scope.
## Continuous Integration

GitHub Actions runs on pull requests targeting `main`.

The CI workflow:

1. Starts PostgreSQL 16
2. Installs dependencies with Bun
3. Generates Prisma Client
4. Applies Prisma migrations
5. Runs TypeScript type checking
6. Runs the complete test suite

This keeps the required checks reproducible before changes are merged.