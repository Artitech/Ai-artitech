import { startServer, app } from "./server/app.js";

if (process.env.NODE_ENV !== "test") {
  startServer();
}

export { app };