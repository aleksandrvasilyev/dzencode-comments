export interface CaptchaTokenPayload {
  h: string;
}

export interface VerifyTokenPayload {
  token: string | undefined;
  answer: string | undefined;
}
