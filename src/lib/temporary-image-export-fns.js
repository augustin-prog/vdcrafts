import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { secrets } from "base44:runtime";
import { allowedTemporaryImageExport, temporaryImageLink } from "./temporary-image-export.server.js";

// Global auth middleware sets private, no-store. No data input, no arbitrary
// signing facility. The service-role operation is called only after every check.
const config = () => secrets.get("TEMP_MIGRATION_PRIVATE_IMAGE");

export const temporaryImageExportStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => ({
    enabled: Boolean(await allowedTemporaryImageExport(context.user, config())),
  }));

export const requestTemporaryImageLink = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(({ context }) => temporaryImageLink(
    context.user,
    config(),
    args => context.getBase44().asServiceRole.integrations.Core.CreateFileSignedUrl(args),
  ));
