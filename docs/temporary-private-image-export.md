# Temporary recovery of a private image before migration

This deliberately isolated change is not part of the future Supabase application. It must not be merged into the migration branch. It adds a read-only export affordance to the existing authenticated Base44 admin page. It does not change entity permissions, project ownership, file visibility, public routes or data. No real file URI, account ID, email, signed URL or credentials are stored in the repository.

## Preconditions
- Obtain authorization to recover the specific asset for migration, keep its backup private, and do not share the temporary URL.
- Review the diff and green CI. Run in the Base44 environment with the existing admin identity; the integration cannot be validated by offline tests.
- Do not use the test Worker, change DNS, or transfer actual records while testing.

## Enable only for the operation
Use the Base44 server secret `TEMP_MIGRATION_PRIVATE_IMAGE`. Set it to a JSON object with exactly two fields: `fileUri` (the exact previously identified internal private URI, supplied privately by the operator), and `expiresAt` (UTC ISO timestamp, no more than two hours in the future). The server rejects the request if fewer than 60 seconds remain. The hard-coded fingerprints restrict the verified admin identity and the exact asset, even if a different secret is set. No client-supplied URI is accepted. An empty, invalid or expired secret disables the export.

- Sign into the allowed admin account; the temporary section is hidden if the server doesn't authorize it.
- Generate a 60-second signed link, open it in a new tab and save the original directly. Don't screenshot, paste, log or forward the link; other parties who receive it may be able to use it until it expires. The app removes the visible link after 45 seconds. Provider logging and actual signature duration depend on Base44; neither can be proven by unit tests.
- Verify that the download is a genuine image rather than an error page; record size, image dimensions and checksum from the downloaded bytes. There is no source checksum in the export, so do not claim independent bit-for-bit verification without a source reference.

## Mandatory cleanup
Immediately after successful download (or if abandoning the operation), remove the temporary secret in Base44. Revert this isolated change, publish the reverted version and confirm the temporary section is absent and the endpoint cannot generate a new link. Previously generated links may remain usable until their expiration. Never delete the original private file, other projects, users or Base44 until the complete migration is verified.

Unit tests: `node --test tests/temporary-image-export.test.mjs`. They use synthetic inputs and a mocked signer, including wrong identities, wrong asset, expired/missing secret, unsafe provider responses and sanitized failures. They do not prove that the real provider accepts a service-role signing request for this asset, or that the live download succeeds.
