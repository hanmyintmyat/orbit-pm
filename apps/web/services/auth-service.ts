import { apiRequest } from "../hooks/use-api";
import type { AuthResponse, LoginInput, SignupInput } from "../types/auth";

export const authService = {
  login: (input: LoginInput) =>
    apiRequest<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  signup: (input: SignupInput) =>
    apiRequest<AuthResponse>("/auth/signup", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  me: () =>
    apiRequest<{ user: AuthResponse["user"] }>("/auth/me", {
      method: "GET",
    }),
};
