import { createServer } from "node:http";

import { yoga } from "./app";

const server = createServer(yoga);

server.listen(4000, () => {
  console.log("GraphQL server running at http://localhost:4000/graphql");
});