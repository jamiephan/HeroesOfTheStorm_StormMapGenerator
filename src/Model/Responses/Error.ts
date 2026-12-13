export interface ErrorResponse {
  error: true;
  message: string;
}

export default function createErrorResponse(message: string): ErrorResponse {
  return {
    error: true,
    message,
  };
}
