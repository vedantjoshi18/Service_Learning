// story: e02s06
import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { renderMultipleVersionsHtml } from '../../render/render-multiple';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
jest.mock('react-native', () => ({ Text: 'Text' }));
jest.mock('react-native-webview', () => ({ WebView: 'WebView' }));
jest.mock('@expo/dom-webview', () => ({ DomWebView: 'DomWebView' }));

// Bun needs both native mocks registered before loading the component.
declare const require: (id: string) => typeof import('../WorksheetPreview');
let WorksheetPreview: typeof import('../WorksheetPreview').WorksheetPreview;
let preview: ReactTestRenderer;

beforeAll(() => {
  WorksheetPreview = require('../WorksheetPreview').WorksheetPreview;
});

afterEach(() => {
  act(() => preview.unmount());
});

function renderPreview(html: string): void {
  act(() => {
    preview = create(<WorksheetPreview html={html} />);
  });
}

test.each(['', '  \n '])('shows an empty state for %j', (html) => {
  renderPreview(html);
  expect(preview.toJSON()).toMatchObject({ type: 'Text', children: ['No worksheet to preview.'] });
});

test('passes the exact HTML through on initial render and updates', () => {
  const html = '  <style>body { font-size: 24px }</style><p>A &amp; B</p>\n';
  renderPreview(html);
  expect(preview.toJSON()).toMatchObject({ type: 'WebView', props: { source: { html } } });
  const updated = html.replace('24px', '36px');
  act(() => preview.update(<WorksheetPreview html={updated} />));
  expect(preview.toJSON()).toMatchObject({ props: { source: { html: updated } } });
});

test('fits and scrolls a long document without dropping pages', () => {
  const pages = Array.from({ length: 100 }, (_, i) => `<body>Page ${i}</body>`);
  const html = renderMultipleVersionsHtml(pages);
  renderPreview(html);
  expect(preview.toJSON()).toMatchObject({
    props: { source: { html }, scalesPageToFit: true, scrollEnabled: true },
  });
});

test('Android isolates the original worksheet in a local sandbox without exporting', () => {
  const AndroidPreview = require('../WorksheetPreview.android').WorksheetPreview;
  const html = '<p title="A &amp; B">Δ</p>'.repeat(100);
  act(() => { preview = create(<AndroidPreview html={html} />); });
  const uri: string = preview.root.findByProps({ accessibilityLabel: 'Worksheet preview' }).props.source.uri;
  expect(uri).toMatch(/^data:text\/html;charset=utf-8,/);
  const document = decodeURIComponent(uri.slice(uri.indexOf(',') + 1));
  expect(document).toContain('sandbox=""');
  const content = document.match(/srcdoc="([^"]*)"/)?.[1];
  expect(content?.replaceAll('&quot;', '"').replaceAll('&amp;', '&')).toBe(html);
});

test('disables scripts and rejects navigation away from local HTML', () => {
  renderPreview('<p>A</p>');
  const props = preview.root.findByProps({ javaScriptEnabled: false }).props;
  expect(props.onShouldStartLoadWithRequest({ url: 'about:blank' })).toBe(true);
  expect(props.onShouldStartLoadWithRequest({ url: 'https://example.invalid' })).toBe(false);
});
