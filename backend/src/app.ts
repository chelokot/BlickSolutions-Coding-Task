import cors from "cors";
import express from "express";
import { HttpError } from "./errors";
import { errorHandler } from "./middleware/error-handler";
import { itemsRouter } from "./routes/items";

const app = express();

app.disable("x-powered-by");
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.use("/items", itemsRouter);

app.use((_request, _response, next) => {
  next(new HttpError(404, "Not found"));
});

app.use(errorHandler);

export { app };
