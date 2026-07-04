import type { AuthResponse } from "../types/auth";

const ACCESS_TOKEN_KEY = "pms.access-token";
const REFRESH_TOKEN_KEY = "pms.refresh-token";
const USER_KEY = "pms.user";

export const authStorage = {
  setSession(payload: AuthResponse) {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(ACCESS_TOKEN_KEY, payload.accessToken);
    window.localStorage.setItem(REFRESH_TOKEN_KEY, payload.refreshToken);
    window.localStorage.setItem(USER_KEY, JSON.stringify(payload.user));
  },

  clear() {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
  },

  getAccessToken() {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(ACCESS_TOKEN_KEY);
  },
};
