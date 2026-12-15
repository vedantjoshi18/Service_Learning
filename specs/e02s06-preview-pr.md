# Live worksheet preview (#10)

<!-- story: e02s06 -->

## Rendering decision

Use `react-native-webview` 14.0.1, the version listed by Expo SDK 58.
Expo Print exports a document but has no embedded preview. Expo's transitive
`@expo/dom-webview` targets DOM components and lacks the same navigation,
script and scaling controls. A WebView takes the existing HTML unchanged,
so worksheet layouts stay in the PDF renderers.

The preview expects self-contained local worksheet HTML. It disables scripts
and rejects navigation away from the local document. This is not a sanitizer
for arbitrary HTML with remote resources. Android uses fit-to-page scaling
and iOS uses its native viewport. Long documents scroll continuously.
Print-only page breaks and margins may look different on screen.

## Verification

Run `bun test && npm test && bun run lint && bun run build` and
`bunx expo install --check`. Both test runners mock the native WebView.

## Device check after integration

1. Mount `<WorksheetPreview html={html} />` in a bounded, full-width container
   using the same HTML passed to PDF export. Leave the PDF flow unchanged.
2. With the app loaded, disconnect the network. Check an empty string shows
   “No worksheet to preview.”
3. Preview a worksheet in portrait. Check the right edge fits and changing
   the font size updates the preview without exporting.
4. Scroll a multi-version worksheet to the final version. Compare the text
   and order with the exported PDF.
