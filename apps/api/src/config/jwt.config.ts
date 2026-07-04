export default () => ({
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? "replace-me",
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? "replace-me-too",
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? "15m",
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? "7d",
  },
});
