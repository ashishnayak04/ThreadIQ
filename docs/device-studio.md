# Device studio

ThreadIQ now opens directly into a no-account wardrobe workspace. Users can add JPG/PNG/WebP clothing photos, label pieces and their intended occasion, delete individual pieces or clear the wardrobe, and reload to recover their collection on the same browser profile. Storage is bounded to 24 pieces and 3.5 MB serialized data. Browser storage is not encrypted or synchronized by ThreadIQ; anyone sharing an unlocked browser profile can see these garment images. Clearing browser/site data removes them. It is not suitable for sensitive images.

**Fitting room** uses the existing browser-local tops overlay. The camera opens only after a user action; users can close it and tab visibility pauses the stream. The browser downloads pose-model assets; the preview does not send camera frames to inference providers. This is not generative garment replacement or a measurement of physical fit. Production generative features remain gated off.

**Ask ThreadIQ** creates a deterministic outfit checklist from the local wardrobe, favoring occasion-tagged pieces and including a layer for cool weather. Missing categories are labeled wardrobe gaps; it does not claim to perform visual matching or AI inference.

The account workspace is separately available from the homepage. Server-backed tools require the full application deployment and account, and their image handling differs from the device-only workspace. A local wardrobe is not automatically copied to an account.

## Verification

Use the production frontend with a fresh browser profile and synthetic garments: add a top and bottom, reload, build a work/cool-weather outfit, select the owned top, access the camera only after consent, close the camera and remove the garments. Verify on phone and laptop. Provider-enabled flows are outside this release. See [private beta](private-beta.md) for server and HTTPS release gates.
