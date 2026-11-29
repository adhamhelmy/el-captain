import * as WebBrowser from 'expo-web-browser';
import { configureApi } from '@/api/client';
import { openLegal } from './legal';

jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(() => Promise.resolve()) }));

describe('openLegal', () => {
  it('opens the policy page on the website, in the app language', async () => {
    configureApi({ baseUrl: 'https://el-captain.app' });
    await openLegal('privacy', 'ar');
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith('https://el-captain.app/privacy?lang=ar');
  });

  it("doesn't throw when the browser can't open", async () => {
    jest.mocked(WebBrowser.openBrowserAsync).mockRejectedValueOnce(new Error('busy'));
    await expect(openLegal('terms', 'en')).resolves.toBeUndefined();
  });
});
