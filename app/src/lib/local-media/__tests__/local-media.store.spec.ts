import { describe, it, expect, vi, beforeEach } from 'vite-plus/test';
import { useLocalMedia } from '../local-media.store';

const rows = vi.hoisted(() => new Map<string, unknown>());

vi.mock('../db', () => ({
  localMediaDb: {
    files: {
      get: async (key: string) => rows.get(key),
      put: async (row: { key: string }) => {
        rows.set(row.key, row);
      },
    },
  },
}));

const fakeHandle = (permission: PermissionState, file?: File) => ({
  queryPermission: vi.fn(async () => permission),
  requestPermission: vi.fn(async () => 'granted' as PermissionState),
  getFile: vi.fn(async () => {
    if (!file) throw new DOMException('gone', 'NotFoundError');
    return file;
  }),
});

const storeRow = (key: string, handle: unknown) =>
  rows.set(key, { key, handle, fileName: 'intro.mp4', mimeType: 'video/mp4' });

const entry = (key: string) => useLocalMedia.getState().entries[key];

describe('useLocalMedia', () => {
  let urlCount = 0;
  const revokeObjectURL = vi.fn();

  beforeEach(() => {
    rows.clear();
    useLocalMedia.setState({ entries: {} });
    urlCount = 0;
    URL.createObjectURL = vi.fn(() => `blob:test/${++urlCount}`);
    revokeObjectURL.mockClear();
    URL.revokeObjectURL = revokeObjectURL;
  });

  it('reports a key this device does not know as missing', async () => {
    await useLocalMedia.getState().resolve('unknown');

    expect(entry('unknown')).toEqual({ status: 'missing' });
  });

  it('makes a stored file playable when read permission is granted', async () => {
    storeRow('k', fakeHandle('granted', new File(['x'], 'intro.mp4', { type: 'video/mp4' })));

    await useLocalMedia.getState().resolve('k');

    expect(entry('k')).toEqual({ status: 'ready', url: 'blob:test/1' });
  });

  it('asks for permission when the browser has not granted it yet', async () => {
    storeRow('k', fakeHandle('prompt', new File(['x'], 'intro.mp4')));

    await useLocalMedia.getState().resolve('k');

    expect(entry('k')).toEqual({ status: 'needs-permission' });
  });

  it('makes the file playable once the operator allows access', async () => {
    storeRow('k', fakeHandle('prompt', new File(['x'], 'intro.mp4')));
    await useLocalMedia.getState().resolve('k');

    await useLocalMedia.getState().allow('k');

    expect(entry('k')?.status).toBe('ready');
  });

  it('reports a file that was moved or deleted as missing', async () => {
    storeRow('k', fakeHandle('granted'));

    await useLocalMedia.getState().resolve('k');

    expect(entry('k')).toEqual({ status: 'missing' });
  });

  it('remembers a picked file so it resolves again later', async () => {
    const file = Object.assign(new File(['x'], 'logo.png', { type: 'image/png' }), {
      handle: fakeHandle('granted', new File(['x'], 'logo.png')),
    });

    const key = await useLocalMedia.getState().register(file as never);
    useLocalMedia.setState({ entries: {} });
    await useLocalMedia.getState().resolve(key);

    expect(entry(key)?.status).toBe('ready');
  });

  it('relinks a key to a new file and releases the old one', async () => {
    storeRow('k', fakeHandle('granted', new File(['x'], 'old.mp4')));
    await useLocalMedia.getState().resolve('k');

    await useLocalMedia.getState().register(new File(['y'], 'new.mp4') as never, 'k');

    expect(entry('k')).toEqual({ status: 'ready', url: 'blob:test/2' });
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test/1');
  });
});
