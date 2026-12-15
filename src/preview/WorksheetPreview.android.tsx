// story: e02s06
import React from 'react';
import { Text } from 'react-native';
import { DomWebView } from '@expo/dom-webview';

// Expo's Android DOM view takes a URI. Keep the worksheet out of its
// JavaScript bridge by placing the unchanged document in a sandboxed frame.
function localPreviewUri(html: string): string {
  const content = html.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  const document = `<!doctype html>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta http-equiv="Content-Security-Policy"
      content="default-src 'none'; style-src 'unsafe-inline'; frame-src about:; img-src data:">
    <style>body { margin: 0 } iframe { width: 100%; height: 100vh; border: 0; display: block }</style>
    <iframe title="Worksheet" sandbox="" srcdoc="${content}"></iframe>`;
  return 'data:text/html;charset=utf-8,' + encodeURIComponent(document);
}

export function WorksheetPreview({ html }: { html: string }): React.JSX.Element {
  if (!html.trim()) return <Text>No worksheet to preview.</Text>;
  return (
    <DomWebView
      accessibilityLabel="Worksheet preview"
      source={{ uri: localPreviewUri(html) }}
      scrollEnabled
    />
  );
}
