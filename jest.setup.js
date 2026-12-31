/* eslint-env jest */

jest.mock('react-native-quick-sqlite', () => ({
  open: jest.fn(() => ({
    execute: jest.fn(),
    executeAsync: jest.fn(async () => ({
      rows: {
        _array: [],
        length: 0,
      },
      insertId: 1,
    })),
    close: jest.fn(),
  })),
}));

jest.mock('react-native-fs', () => ({
  DownloadDirectoryPath: '/mock/downloads',
  DocumentDirectoryPath: '/mock/documents',
  writeFile: jest.fn(async () => {}),
  readFile: jest.fn(async () => '[]'),
}));

jest.mock('@react-native-documents/picker', () => ({
  errorCodes: {
    OPERATION_CANCELED: 'OPERATION_CANCELED',
  },
  isErrorWithCode: jest.fn(() => false),
  keepLocalCopy: jest.fn(async () => []),
  pick: jest.fn(async () => []),
  types: {
    json: 'application/json',
    plainText: 'text/plain',
    allFiles: '*/*',
  },
}));

jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }) => React.createElement(View, null, children),
    SafeAreaView: ({ children, style }) => React.createElement(View, { style }, children),
  };
});
