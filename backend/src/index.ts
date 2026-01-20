import type { Server } from "http";
import { app } from "./app";
import { config } from "./config";
import { connectDatabase, disconnectDatabase } from "./database";

const start = async (): Promise<Server> => {
  await connectDatabase();
  return app.listen(config.port, () => {
    process.stdout.write(`Server listening on port ${config.port}\n`);
  });
};

const stopServer = (server: Server): Promise<void> =>
  new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });

let isShuttingDown = false;

const shutdown = async (server: Server, signal: NodeJS.Signals): Promise<void> => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  process.stdout.write(`Received ${signal}, shutting down.\n`);

  try {
    await stopServer(server);
  } catch (error: unknown) {
    process.stderr.write(`Failed to close server: ${String(error)}\n`);
  }

  try {
    await disconnectDatabase();
  } catch (error: unknown) {
    process.stderr.write(`Failed to disconnect database: ${String(error)}\n`);
  }

  process.exit(0);
};

const registerShutdown = (server: Server): void => {
  process.on("SIGTERM", () => {
    void shutdown(server, "SIGTERM");
  });

  process.on("SIGINT", () => {
    void shutdown(server, "SIGINT");
  });
};

start()
  .then((server) => {
    registerShutdown(server);
  })
  .catch((error: unknown) => {
    process.stderr.write(`Failed to start server: ${String(error)}\n`);
    process.exit(1);
  });
