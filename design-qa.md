# Fitting room design QA

final result: passed

Source visual truth: [approved Superdesign capture](docs/audit/14-superdesign-proposal.png), draft fc85f85c-c2e4-4438-bfd8-bd66d4d69c6a, version 5.
Implementation: [browser-rendered result](docs/audit/16-finished-real-result.png), `/try-on`, authenticated historical real-result state.

Desktop CSS viewport: 1440 x 1000, deviceScaleFactor 1. Source full capture: 1440 x 1106 pixels. Implementation: 1440 x 1317 pixels; additional operational sections account for the extra height. Both normalized to their top 1440 x 1000 pixels without rescaling for comparison. No browser chrome or device frames.

## Findings and iteration history

The first comparison was blocked by moderate visual drift:

- P2: heading was larger and displaced the photo stage. Changed display type to 36px and reduced heading spacing before the first combined capture.
- P2: wardrobe-saving and repeated guidance crowded the primary panel; explanatory copy followed result actions instead of preceding them. Moved wardrobe saving into its disclosure, removed redundant result guidance and restored the approved information order.
- P2: desktop navigation rows were too widely separated. Reduced desktop row height and gaps while retaining larger mobile targets.

Evidence before the final panel/navigation fixes: [combined comparison](docs/audit/20-design-comparison-before.png).
Evidence after fixes: [combined comparison](docs/audit/22-design-comparison-after.png), with source left and implementation right. [Focused panel comparison](docs/audit/23-panel-comparison.png) checks readable typography, garment imagery, selectors, button hierarchy and spacing at native density. No actionable P0/P1/P2 visual findings remain in this scope.

## Required fidelity surfaces

- Typography: Playfair Display heading and Inter interface retain the approved hierarchy and wrapping. Normal-case action labels and slightly larger controls are intentional readability choices. The original product logo component is preserved; the design itself used a capture of that component.
- Spacing/layout: same 256px sidebar, 48px desktop main padding and approximately 615px portrait stage. Panel order now matches the design. Minor vertical offsets and extra operational disclosures are accepted. Mobile stacks the stage and garment panel, with persistent navigation and generate control.
- Colors/tokens: cream canvas, warm thin borders, dark primary action and muted body copy follow the target. No decorative gradient or substitute illustration was introduced.
- Imagery: the same successful real model photo and garment image appear in source and implementation. The main stage contains one generated image, not a garment layered over the original. Cropping preserves the subject and garment silhouette. No image asset was recreated as CSS art.
- Copy/content: result guidance matches the approved wording. Dynamic quota, public-sharing explanation and “Generate another result” communicate actual app behavior. Physical sizing is explicitly not claimed.

## Interaction and responsive checks

Playwright with installed Edge tested photo-first entry, no automatic camera request, restored real-result display, original/result toggle, comparison slider, download, save, sharing, garment switching without losing the person, dress-category test generation, optional suggestions and mobile overflow. Final run recorded zero page exceptions and zero unexpected API failures.

Camera capture was separately tested with a simulated device: explicit start, video stream, countdown, capture, release of all tracks and zero MediaPipe requests in photo-capture mode. Permission-denied recovery also passed.

Mobile evidence: [entry](docs/audit/17-finished-mobile.png), [result](docs/audit/21-finished-mobile-result.png), [camera denial](docs/audit/18-finished-camera-fallback.png). CSS viewport 390 x 844 at density 1; no horizontal overflow. Fixed controls remain visible. Full-page images show fixed bars at the captured viewport position; they are not inline document sections.

## Evidence limits and follow-up polish

The displayed real result is a historical successful inference replayed through the actual API and storage in an isolated audit account, not a fresh inference. New-generation workflow checks used the explicitly labeled fake provider because hosted GPU quota is exhausted. The test provider is removed from the running app configuration for handoff.

This pass does not establish arbitrary garment support, physical fit accuracy, live fabric simulation, general model quality, real-device camera quality or complete WCAG conformance. Dedicated keyboard/screen-reader and body/garment benchmark testing remain product work. P3: small logo scaling and button typography can be aligned more tightly if exact pixel matching becomes a requirement.

## Implementation checklist

- [x] Implement approved result-first composition and actual clothing-replacement display.
- [x] Fix typography, panel hierarchy and navigation spacing; recapture and compare.
- [x] Check desktop/mobile, result actions and camera lifecycle.
- [x] Record provider-capacity limitations and distinguish real inference from test generation.
