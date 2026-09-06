import express from "express";
import cors from "cors";
import helmet from "helmet";
import routes from "./routes";
import { errorMiddleware } from "./middleware/error.middleware";
import { notFoundMiddleware } from "./middleware/not-found.middleware";
import { requestLoggerMiddleware } from "./middleware/request-logger.middleware";

export const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(requestLoggerMiddleware);

// Mount API routes under /api namespace
app.use("/api", routes);

// 404 Handler
app.use(notFoundMiddleware);

// Global Error Handler
app.use(errorMiddleware);
