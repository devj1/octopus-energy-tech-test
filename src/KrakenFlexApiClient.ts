import axios, { AxiosInstance } from "axios";
import { Outage, SiteInfo, EnhancedOutage } from "./types";

export class KrakenFlexApiClient {
  private client: AxiosInstance;
  private readonly maxRetries = 5;
  private readonly initialRetryDelayMs = 1000;

  constructor(readonly baseUrl: string, readonly apiKey: string) {
    this.client = axios.create({
      baseURL: this.baseUrl,
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
      },
    });
  }

  private async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async retryWithBackoff<T>(operation: () => Promise<T>): Promise<T> {
    let lastError: any;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;

        if (
          axios.isAxiosError(error) &&
          error.response?.status === 500 &&
          attempt < this.maxRetries
        ) {
          const delayMs = this.initialRetryDelayMs * Math.pow(2, attempt);
          await this.sleep(delayMs);
          continue;
        }

        throw error;
      }
    }

    throw lastError;
  }

  async getOutages(): Promise<Outage[]> {
    return this.retryWithBackoff(async () => {
      const response = await this.client.get<Outage[]>("/outages");
      return response.data;
    });
  }

  async getSiteInfo(siteId: string): Promise<SiteInfo> {
    return this.retryWithBackoff(async () => {
      const response = await this.client.get<SiteInfo>(`/site-info/${siteId}`);
      return response.data;
    });
  }

  async postSiteOutages(
    siteId: string,
    outages: EnhancedOutage[]
  ): Promise<void> {
    return this.retryWithBackoff(async () => {
      await this.client.post(`/site-outages/${siteId}`, outages);
    });
  }
}
