import { ApiError } from "@/lib/api";

export function toApiError(cause: unknown): ApiError {
  return cause instanceof ApiError
    ? cause
    : new ApiError(0, "client_error", "Something went wrong. Please try again.");
}
