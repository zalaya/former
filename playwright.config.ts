export const baseConfig = {
  use: {
    browserName: 'chromium' as const
  },
  webServer: {
    reuseExistingServer: false,
    timeout: 120_000
  }
}
