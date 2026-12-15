import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "io.github.satyamjha108.campusos",
  appName: "CampusOS",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
};

export default config;
