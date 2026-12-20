import { readFile } from "node:fs/promises";
import type { Request, Response } from "express";
import swaggerUi from "swagger-ui-express";

const DESCRIPTION_FILE = new URL("../../docs/openapi.yaml", import.meta.url);

// Not res.sendFile(): its 404 for a missing file shows the path on the disk.
export async function getDescription(
  _req: Request,
  res: Response,
): Promise<void> {
  const description = await readFile(DESCRIPTION_FILE);
  res.type("yaml").send(description);
}

export const showPage = swaggerUi.setup(undefined, {
  // Relative to the page, so it does not depend on where the router is mounted.
  swaggerUrl: "openapi.yaml",
  // The default sends the address of the description to validator.swagger.io.
  swaggerOptions: { validatorUrl: null },
});
