# Live worksheet preview (#10)

<!-- story: e02s06 -->

## Rendering decision

Expo Print exports a document but has no embedded preview. Both preview
components reuse the PDF renderer's HTML so worksheet layouts stay in one place.

Android uses `@expo/dom-webview` with a local data URI and a sandboxed
frame containing the original worksheet. The previous renderer closed Expo Go
on a Samsung A37 running Android 17. The user confirmed the new preview opens
on that device. The native cause of the crash remains unverified.

iOS uses `react-native-webview` 14.0.1 with scripts disabled and navigation
restricted to the local document. Both expect self-contained worksheet HTML.
Long documents scroll continuously.
Print-only page breaks and margins may look different on screen.

## Verification

Run `bun test && npm test && bun run lint && bun run build` and
`bunx expo install --check`. Both test runners mock the native WebView.

## Device check on the integrated testing branch

1. Open the app and choose a template.
2. With the app loaded, disconnect the network and tap Preview Worksheet.
3. Preview a worksheet in portrait. Check the right edge fits and changing
   the font size updates the preview without exporting.
4. Scroll a multi-version worksheet to the final version. Compare the text
   and order with the exported PDF.
