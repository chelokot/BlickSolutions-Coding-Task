import mongoose from "mongoose";
import { config } from "./config";

export const connectDatabase = async (): Promise<void> => {
  await mongoose.connect(config.mongoUri);
};

export const disconnectDatabase = async (): Promise<void> => {
  await mongoose.disconnect();
};
