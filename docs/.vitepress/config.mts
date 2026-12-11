import { defineConfig } from "vitepress";

const posthogEnabled = process.env.FRONTEND_POSTHOG_ENABLED === "true";
const posthogHost = process.env.FRONTEND_POSTHOG_HOST || "/_cdp";
const posthogUiHost =
  process.env.FRONTEND_POSTHOG_UI_HOST || "https://eu.posthog.com";
const posthogSessionReplayEnabled =
  process.env.FRONTEND_POSTHOG_SESSION_REPLAY_ENABLED !== "false";

export default defineConfig({
  title: "CDP Adaptation & Action Explorer",
  description: "An introduction to the CDP Adaptation & Action Explorer site.",
  base: "/docs/",
  head: [
    ["link", { rel: "icon", href: "/docs/favicon.ico?v=cdpf-20261201" }],
    [
      "link",
      {
        rel: "icon",
        type: "image/svg+xml",
        href: "/docs/icon.svg?v=cdpf-20261201",
      },
    ],
    [
      "link",
      {
        rel: "apple-touch-icon",
        href: "/docs/apple-icon.png?v=cdpf-20261201",
      },
    ],
  ],
  cleanUrls: true,
  ignoreDeadLinks: [
    (url) => url.startsWith("../") || url.startsWith("./../"),
  ],
  vite: {
    define: {
      __DOCS_POSTHOG__: JSON.stringify({
        enabled: posthogEnabled,
        key: process.env.FRONTEND_POSTHOG_KEY || "",
        host: posthogHost,
        uiHost: posthogUiHost,
        sessionReplayEnabled: posthogSessionReplayEnabled,
      }),
    },
  },
  themeConfig: {
    logo: "/icon.svg",
    nav: [
      { text: "Introduction", link: "/" },
      { text: "Site tour", link: "/tour" },
    ],
    sidebar: [
      {
        text: "About the site",
        items: [
          { text: "Introduction", link: "/" },
          { text: "Site tour", link: "/tour" },
        ],
      },
      {
        text: "For developers",
        items: [
          {
            text: "Backend & data docs",
            link: "https://github.com/CDPworldwide/CDPworldwide-aex-admin/tree/main/docs",
          },
        ],
      },
    ],
    socialLinks: [
      { icon: "github", link: "https://github.com/CDPworldwide/cdp-adapt-ex" },
    ],
    search: {
      provider: "local",
    },
  },
});
