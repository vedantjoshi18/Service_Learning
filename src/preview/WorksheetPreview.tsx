// story: e02s06
import React from 'react';
import { Text } from 'react-native';
import { WebView } from 'react-native-webview';

// Static HTML loads at about:blank. Route all other URLs through this
// decision so links cannot fall through to the device browser.
function allowLocalDocument({ url }: { url: string }): boolean {
  return url === 'about:blank';
}

export function WorksheetPreview({ html }: { html: string }): React.JSX.Element {
  if (!html.trim()) return <Text>No worksheet to preview.</Text>;

  return (
    <WebView
      accessibilityLabel="Worksheet preview"
      source={{ html }}
      originWhitelist={['*']}
      onShouldStartLoadWithRequest={allowLocalDocument}
      javaScriptEnabled={false}
      setSupportMultipleWindows={false}
      dataDetectorTypes="none"
      scalesPageToFit
      scrollEnabled
    />
  );
}
