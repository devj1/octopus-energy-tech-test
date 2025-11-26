import axios from 'axios';
import { KrakenFlexApiClient } from './KrakenFlexApiClient';
import { Outage, SiteInfo, EnhancedOutage } from './types';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('KrakenFlexApiClient', () => {
  let client: KrakenFlexApiClient;
  const mockApiKey = 'test-api-key-123';
  const mockBaseUrl = 'https://test.api.com/v1';

  beforeEach(() => {
    jest.clearAllMocks();

    const mockAxiosInstance = {
      get: jest.fn(),
      post: jest.fn(),
    };

    mockedAxios.create.mockReturnValue(mockAxiosInstance as any);

    client = new KrakenFlexApiClient(mockBaseUrl, mockApiKey);
  });

  describe('constructor', () => {
    it('should create axios instance with correct configuration', () => {
      expect(mockedAxios.create).toHaveBeenCalledWith({
        baseURL: mockBaseUrl,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': mockApiKey,
        },
      });
    });
  });

  describe('getOutages', () => {
    it('should return outages on successful request', async () => {
      const mockOutages: Outage[] = [
        {
          id: 'a',
          begin: '2025-01-01T00:00:00.000Z',
          end: '2025-01-02T00:00:00.123Z',
        },
        {
          id: 'b',
          begin: '2025-02-01T00:00:00.000Z',
          end: '2025-02-02T00:00:00.000Z',
        },
      ];

      const mockAxiosInstance = mockedAxios.create() as any;
      mockAxiosInstance.get.mockResolvedValue({ data: mockOutages });

      const result = await client.getOutages();

      expect(mockAxiosInstance.get).toHaveBeenCalledWith('/outages');
      expect(result).toEqual(mockOutages);
    });

    it('should throw error on 403 Forbidden', async () => {
      const mockAxiosInstance = mockedAxios.create() as any;
      const mockError = {
        isAxiosError: true,
        response: {
          status: 403,
          data: {
            message:
              'You do not have the required permissions to make this request.',
          },
        },
        message: 'Request failed with status code 403',
      };
      mockAxiosInstance.get.mockRejectedValue(mockError);

      await expect(client.getOutages()).rejects.toEqual(mockError);
    });

    it('should throw error on 429 Rate Limit', async () => {
      const mockAxiosInstance = mockedAxios.create() as any;
      const mockError = {
        isAxiosError: true,
        response: {
          status: 429,
          data: {
            message: "You've exceeded your limit for your API key.",
          },
        },
        message: 'Request failed with status code 429',
      };
      mockAxiosInstance.get.mockRejectedValue(mockError);

      await expect(client.getOutages()).rejects.toEqual(mockError);
    });
  });

  describe('getSiteInfo', () => {
    const siteId = 'site-1';

    it('should return site info on successful request', async () => {
      const mockSiteInfo: SiteInfo = {
        id: 'site-1',
        name: 'Site 1',
        devices: [
          {
            id: 'a',
            name: 'Device 1',
          },
          {
            id: 'b',
            name: 'Device 2',
          },
        ],
      };

      const mockAxiosInstance = mockedAxios.create() as any;
      mockAxiosInstance.get.mockResolvedValue({ data: mockSiteInfo });

      const result = await client.getSiteInfo(siteId);

      expect(mockAxiosInstance.get).toHaveBeenCalledWith(
        `/site-info/${siteId}`
      );
      expect(result).toEqual(mockSiteInfo);
    });

    it('should throw error on 404 Not Found', async () => {
      const mockAxiosInstance = mockedAxios.create() as any;
      const mockError = {
        isAxiosError: true,
        response: {
          status: 404,
          data: {
            message: 'You have requested a resource that does not exist.',
          },
        },
        message: 'Request failed with status code 404',
      };
      mockAxiosInstance.get.mockRejectedValue(mockError);

      await expect(client.getSiteInfo(siteId)).rejects.toEqual(mockError);
    });

    it('should throw error on network failure', async () => {
      const mockAxiosInstance = mockedAxios.create() as any;
      const mockError = {
        isAxiosError: true,
        message: 'Network error',
      };
      mockAxiosInstance.get.mockRejectedValue(mockError);

      await expect(client.getSiteInfo(siteId)).rejects.toEqual(mockError);
    });
  });

  describe('postSiteOutages', () => {
    const siteId = 'site-1';
    const mockEnhancedOutages: EnhancedOutage[] = [
      {
        id: 'a',
        name: 'Device 1',
        begin: '2025-01-01T00:00:00.000Z',
        end: '2025-01-02T00:00:00.000Z',
      },
      {
        id: 'b',
        name: 'Device 2',
        begin: '2025-01-03T00:00:00.000Z',
        end: '2025-01-04T00:00:00.000Z',
      },
    ];

    it('should post site outages successfully', async () => {
      const mockAxiosInstance = mockedAxios.create() as any;
      mockAxiosInstance.post.mockResolvedValue({ data: {} });

      await client.postSiteOutages(siteId, mockEnhancedOutages);

      expect(mockAxiosInstance.post).toHaveBeenCalledWith(
        `/site-outages/${siteId}`,
        mockEnhancedOutages
      );
    });

    it('should throw error on 404 Not Found', async () => {
      const mockAxiosInstance = mockedAxios.create() as any;
      const mockError = {
        isAxiosError: true,
        response: {
          status: 404,
          data: {
            message: 'You have requested a resource that does not exist.',
          },
        },
        message: 'Request failed with status code 404',
      };
      mockAxiosInstance.post.mockRejectedValue(mockError);

      await expect(
        client.postSiteOutages(siteId, mockEnhancedOutages)
      ).rejects.toEqual(mockError);
    });

    it('should throw error on 403 Forbidden', async () => {
      const mockAxiosInstance = mockedAxios.create() as any;
      const mockError = {
        isAxiosError: true,
        response: {
          status: 403,
          data: {
            message:
              'You do not have the required permissions to make this request.',
          },
        },
        message: 'Request failed with status code 403',
      };
      mockAxiosInstance.post.mockRejectedValue(mockError);

      await expect(
        client.postSiteOutages(siteId, mockEnhancedOutages)
      ).rejects.toEqual(mockError);
    });
  });

  describe('retry mechanism with exponential backoff', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should retry on 500 error and eventually succeed', async () => {
      const mockAxiosInstance = mockedAxios.create() as any;
      const mockOutages: Outage[] = [
        {
          id: 'a',
          begin: '2025-01-01T00:00:00.000Z',
          end: '2025-01-02T00:00:00.000Z',
        },
      ];

      const mock500Error = {
        isAxiosError: true,
        response: {
          status: 500,
          data: {
            message: 'Internal Server Error',
          },
        },
        message: 'Request failed with status code 500',
      };

      mockAxiosInstance.get
        .mockRejectedValueOnce(mock500Error)
        .mockRejectedValueOnce(mock500Error)
        .mockResolvedValueOnce({ data: mockOutages });

      (mockedAxios.isAxiosError as any) = jest.fn().mockReturnValue(true);

      const promise = client.getOutages();

      await jest.advanceTimersByTimeAsync(1000);
      await jest.advanceTimersByTimeAsync(2000);

      const result = await promise;

      expect(result).toEqual(mockOutages);
      expect(mockAxiosInstance.get).toHaveBeenCalledTimes(3);
    });

    it('should retry up to 5 times with exponential backoff then throw', async () => {
      const mockAxiosInstance = mockedAxios.create() as any;
      const mock500Error = {
        isAxiosError: true,
        response: {
          status: 500,
          data: {
            message: 'Internal Server Error',
          },
        },
        message: 'Request failed with status code 500',
      };

      mockAxiosInstance.get.mockRejectedValue(mock500Error);
      (mockedAxios.isAxiosError as any) = jest.fn().mockReturnValue(true);

      const promiseResult = client.getOutages().catch(error => error);

      await jest.runAllTimersAsync();

      const error = await promiseResult;
      expect(error).toEqual(mock500Error);
      expect(mockAxiosInstance.get).toHaveBeenCalledTimes(6);
    });

    it('should not retry on 404 error', async () => {
      const mockAxiosInstance = mockedAxios.create() as any;
      const mock404Error = {
        isAxiosError: true,
        response: {
          status: 404,
          data: {
            message: 'Not Found',
          },
        },
        message: 'Request failed with status code 404',
      };

      mockAxiosInstance.get.mockRejectedValue(mock404Error);
      (mockedAxios.isAxiosError as any) = jest.fn().mockReturnValue(true);

      await expect(client.getOutages()).rejects.toEqual(mock404Error);
      expect(mockAxiosInstance.get).toHaveBeenCalledTimes(1);
    });

    it('should not retry on 403 error', async () => {
      const mockAxiosInstance = mockedAxios.create() as any;
      const mock403Error = {
        isAxiosError: true,
        response: {
          status: 403,
          data: {
            message: 'Forbidden',
          },
        },
        message: 'Request failed with status code 403',
      };

      mockAxiosInstance.get.mockRejectedValue(mock403Error);
      (mockedAxios.isAxiosError as any) = jest.fn().mockReturnValue(true);

      await expect(client.getOutages()).rejects.toEqual(mock403Error);
      expect(mockAxiosInstance.get).toHaveBeenCalledTimes(1);
    });

    it('should retry 500 errors for getSiteInfo', async () => {
      const mockAxiosInstance = mockedAxios.create() as any;
      const mockSiteInfo: SiteInfo = {
        id: 'site-1',
        name: 'Site 1',
        devices: [],
      };

      const mock500Error = {
        isAxiosError: true,
        response: {
          status: 500,
          data: {
            message: 'Internal Server Error',
          },
        },
        message: 'Request failed with status code 500',
      };

      mockAxiosInstance.get
        .mockRejectedValueOnce(mock500Error)
        .mockResolvedValueOnce({ data: mockSiteInfo });

      (mockedAxios.isAxiosError as any) = jest.fn().mockReturnValue(true);

      const promise = client.getSiteInfo('site-1');

      await jest.advanceTimersByTimeAsync(1000);

      const result = await promise;

      expect(result).toEqual(mockSiteInfo);
      expect(mockAxiosInstance.get).toHaveBeenCalledTimes(2);
    });

    it('should retry 500 errors for postSiteOutages', async () => {
      const mockAxiosInstance = mockedAxios.create() as any;
      const siteId = 'site-1';
      const mockEnhancedOutages: EnhancedOutage[] = [
        {
          id: 'a',
          name: 'Device 1',
          begin: '2025-01-01T00:00:00.000Z',
          end: '2025-01-02T00:00:00.000Z',
        },
      ];

      const mock500Error = {
        isAxiosError: true,
        response: {
          status: 500,
          data: {
            message: 'Internal Server Error',
          },
        },
        message: 'Request failed with status code 500',
      };

      mockAxiosInstance.post
        .mockRejectedValueOnce(mock500Error)
        .mockResolvedValueOnce({ data: {} });

      (mockedAxios.isAxiosError as any) = jest.fn().mockReturnValue(true);

      const promise = client.postSiteOutages(siteId, mockEnhancedOutages);

      await jest.advanceTimersByTimeAsync(1000);

      await promise;

      expect(mockAxiosInstance.post).toHaveBeenCalledTimes(2);
    });
  });
});
