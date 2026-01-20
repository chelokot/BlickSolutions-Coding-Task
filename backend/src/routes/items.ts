import { Router } from "express";
import { HttpError } from "../errors";
import { asyncHandler } from "../middleware/async-handler";
import { ShoppingItemModel } from "../models/shopping-item";
import { parseCreateItemInput, parseUpdateItemInput, requireObjectId } from "../validation";

const itemsRouter = Router();

itemsRouter.get(
  "/",
  asyncHandler(async (_request, response) => {
    const items = await ShoppingItemModel.find().sort({ createdAt: -1 });
    response.json(items);
  })
);

itemsRouter.post(
  "/",
  asyncHandler(async (request, response) => {
    const payload: unknown = request.body;
    const { name } = parseCreateItemInput(payload);
    const item = await ShoppingItemModel.create({ name, bought: false });
    response.status(201).json(item);
  })
);

itemsRouter.put(
  "/:id",
  asyncHandler(async (request, response) => {
    const id = request.params.id;
    requireObjectId(id, "id");
    const payload: unknown = request.body;
    const { bought } = parseUpdateItemInput(payload);

    const item = await ShoppingItemModel.findByIdAndUpdate(
      id,
      { bought },
      { new: true, runValidators: true }
    );

    if (!item) {
      throw new HttpError(404, "Item not found");
    }

    response.json(item);
  })
);

itemsRouter.delete(
  "/:id",
  asyncHandler(async (request, response) => {
    const id = request.params.id;
    requireObjectId(id, "id");

    const item = await ShoppingItemModel.findByIdAndDelete(id);

    if (!item) {
      throw new HttpError(404, "Item not found");
    }

    response.status(204).send();
  })
);

export { itemsRouter };
