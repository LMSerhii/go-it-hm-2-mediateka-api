import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import { notFound } from "../middleware/not-found.ts";
import { getDescription, showPage } from "./docs.controller.ts";

export const docsRouter = Router();

docsRouter.get("/openapi.yaml", getDescription);

// The sample page of Swagger UI: it shows the description of another API.
docsRouter.use("/index.html", notFound);

// Must come before the page: it redirects /docs to /docs/, and the page loads
// its assets and the description by relative paths.
docsRouter.use(swaggerUi.serve);
docsRouter.get("/", showPage);
