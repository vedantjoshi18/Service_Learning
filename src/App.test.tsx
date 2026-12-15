// story: e01s01
import React from 'react';
import { act, create, ReactTestInstance, ReactTestRenderer } from 'react-test-renderer';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('react-native', () => ({
  View: 'View',
  BackHandler: { addEventListener: jest.fn(() => ({ remove: jest.fn() })) },
  Text: 'Text',
  TextInput: 'TextInput',
  Button: 'Button',
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  StyleSheet: { create: (obj: any) => obj },
  Platform: { OS: 'ios' },
  Alert: { alert: jest.fn() },
}));

jest.mock('react-native-webview', () => ({ WebView: 'WebView' }));

jest.mock('expo-print', () => ({
  printToFileAsync: jest.fn(async () => ({
    uri: 'file:///tmp/test.pdf',
    numberOfPages: 1,
    base64: 'JVBERi0=',
  })),
}));

jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///scoped-cache/',
  EncodingType: { Base64: 'base64' },
  writeAsStringAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => ({})),
}));

// Loaded via require in beforeAll (not top-level await, not static import) so
// this suite runs under both runners: Bun registers jest.mock calls before the
// load, Jest hoists them, and both provide CommonJS require.
declare const require: <T>(id: string) => T;
let App: (typeof import('./App'))['default'];

beforeAll(() => {
  App = require<typeof import('./App')>('./App').default;
});

function renderApp(): ReactTestRenderer {
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(<App />);
  });
  return renderer;
}

function findByLabel(root: ReactTestInstance, label: string) {
  return root.findAll(
    (node: ReactTestInstance) => node.props?.accessibilityLabel === label,
  );
}

function press(component: ReactTestInstance) {
  act(() => {
    component.props.onPress();
  });
}

async function pressAsync(component: ReactTestInstance) {
  await act(async () => {
    await component.props.onPress();
  });
}

describe('App', () => {
  it('handles Android Back only while the preview is open', () => {
    const { BackHandler } = require<typeof import('react-native')>('react-native');
    const listen = BackHandler.addEventListener as jest.MockedFunction<typeof BackHandler.addEventListener>;
    const root = renderApp().root;
    press(findByLabel(root, 'Preview Worksheet')[0]);
    const [event, goBack] = listen.mock.calls[listen.mock.calls.length - 1];
    const subscription = listen.mock.results[listen.mock.results.length - 1].value;
    expect(event).toBe('hardwareBackPress');
    act(() => {
      expect(goBack({ type: event, timeStamp: 0 })).toBe(true);
    });
    expect(findByLabel(root, 'Worksheet App')).toHaveLength(1);
    expect(subscription.remove).toHaveBeenCalledTimes(1);
  });

  // story: e02s06
  it('preserves edits and exports the preview HTML only when requested', async () => {
    const { printToFileAsync } = require<typeof import('expo-print')>('expo-print');
    const root = renderApp().root;
    act(() => findByLabel(root, 'Letters input')[0].props.onChangeText('Z'));
    press(findByLabel(root, 'Preview Worksheet')[0]);
    expect(findByLabel(root, 'Worksheet App')).toHaveLength(0);
    const html = findByLabel(root, 'Worksheet preview')[0].props.source.html;
    expect(html).toContain('<section');
    expect(printToFileAsync).not.toHaveBeenCalled();
    press(findByLabel(root, 'Back to editing')[0]);
    expect(findByLabel(root, 'Worksheet preview')).toHaveLength(0);
    expect(findByLabel(root, 'Letters input')[0].props.value).toBe('Z');
    await pressAsync(findByLabel(root, 'Generate PDF button')[0]);
    expect(printToFileAsync).toHaveBeenCalledWith(expect.objectContaining({ html }));
  });

  it('renders without crashing', () => {
    const renderer = renderApp();
    expect(renderer).toBeTruthy();
  });

  it('renders accessible title and alphabet template by default', () => {
    const root = renderApp().root;
    expect(findByLabel(root, 'App title').length).toBeGreaterThan(0);
    expect(findByLabel(root, 'Letters input').length).toBeGreaterThan(0);
    expect(findByLabel(root, 'Font size input').length).toBeGreaterThan(0);
    expect(findByLabel(root, 'Version count input').length).toBeGreaterThan(0);
    expect(findByLabel(root, 'Generate PDF button').length).toBeGreaterThan(0);
  });

  it('switches to match-the-following template', () => {
    const renderer = renderApp();
    press(findByLabel(renderer.root, 'Template: match')[0]);
    expect(findByLabel(renderer.root, 'Pairs input').length).toBeGreaterThan(0);
    expect(findByLabel(renderer.root, 'Letters input').length).toBe(0);
  });

  it('switches to which-is-bigger template', () => {
    const renderer = renderApp();
    press(findByLabel(renderer.root, 'Template: bigger')[0]);
    expect(findByLabel(renderer.root, 'Comparisons input').length).toBeGreaterThan(0);
  });

  it('shares the generated PDF with an application/pdf share intent', async () => {
    const Sharing = require<typeof import('expo-sharing')>('expo-sharing');
    const { Alert } = require<typeof import('react-native')>('react-native');
    const renderer = renderApp();

    await pressAsync(findByLabel(renderer.root, 'Generate PDF button')[0]);
    await pressAsync(findByLabel(renderer.root, 'Share PDF button')[0]);

    expect(Sharing.shareAsync).toHaveBeenCalledWith(
      expect.stringMatching(/^file:\/\/\/scoped-cache\/worksheet-\d+\.pdf$/),
      {
        mimeType: 'application/pdf',
        UTI: 'com.adobe.pdf',
        dialogTitle: 'Share worksheet PDF',
      },
    );
    expect(Alert.alert).not.toHaveBeenCalled();
  });
});
