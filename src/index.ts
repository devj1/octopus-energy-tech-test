import { KrakenFlexApiClient } from "./KrakenFlexApiClient";
import * as dotenv from "dotenv";

dotenv.config();

const config = {
  apiKey: process.env.API_KEY || "",
  baseUrl: process.env.BASE_URL || "https://api.krakenflex.systems/interview-tests-mock-api/v1",
  siteId: process.env.SITE_ID || "norwich-pear-tree",
  cutoffDate: process.env.CUTOFF_DATE || "2022-01-01T00:00:00.000Z",
};

const main = async () => {
  const apiClient = new KrakenFlexApiClient(config.baseUrl, config.apiKey);

  const siteInfo = await apiClient.getSiteInfo(config.siteId);
  console.log("site info retrieved: ", siteInfo);

  const allOutages = await apiClient.getOutages();
  console.log(`${allOutages.length} total outages`);

  const deviceMap = new Map(
    siteInfo.devices.map((device) => [device.id, device.name])
  );

  const enhancedOutages = allOutages
    .filter((outage) => {
      const deviceName = deviceMap.get(outage.id);
      return (
        deviceName !== undefined &&
        new Date(outage.begin) >= new Date(config.cutoffDate)
      );
    })
    .map((outage) => ({
      ...outage,
      name: deviceMap.get(outage.id)!,
    }));

  console.log(`${enhancedOutages.length} outages that match criteria`);

  await apiClient.postSiteOutages(config.siteId, enhancedOutages);
  console.log("posted all outages to site outages endpoint");
};

main().catch((err) => {
  console.error(`Process failed with exception: ${err.message || err}`);
  process.exit(1);
});
