import type { CapacitorConfig } from "@capacitor/cli";

const serverUrl = process.env.CAPACITOR_SERVER_URL?.trim();

const config: CapacitorConfig = {
  appId: "ir.aster.planner",
  appName: "Aster",
  webDir: "public",
  android: {
    allowBackup: false,
    backgroundColor: "#e8ecf4",
  },
  ...(serverUrl
    ? {
        server: {
          url: serverUrl,
          cleartext: false,
        },
      }
    : {}),
};

export default config;