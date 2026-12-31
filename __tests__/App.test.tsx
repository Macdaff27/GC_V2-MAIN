/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { open } from 'react-native-quick-sqlite';
import App from '../App';

beforeEach(() => {
  jest.clearAllMocks();
});

test('renders correctly with single DB connection per database and no reload loop', async () => {
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;

  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App />);
  });

  // Flush microtasks from async SQLite loadClients()
  await ReactTestRenderer.act(async () => {
    await Promise.resolve();
  });

  const openMock = open as jest.Mock;
  expect(openMock).toHaveBeenCalledTimes(2);
  expect(openMock).toHaveBeenNthCalledWith(1, { name: 'monprojet.db' });
  expect(openMock).toHaveBeenNthCalledWith(2, { name: 'monprojet_archive.db' });

  const mainDbConn = openMock.mock.results[0].value;
  expect(mainDbConn.executeAsync).toHaveBeenCalledTimes(3); // clients, frais, telephones

  await ReactTestRenderer.act(async () => {
    renderer?.unmount();
  });

  expect(mainDbConn.close).toHaveBeenCalledTimes(1);
});
