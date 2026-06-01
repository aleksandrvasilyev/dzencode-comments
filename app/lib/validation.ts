// Client-side mirrors of the server validation rules. The server remains the
// source of truth (defence in depth), but validating here gives instant feedback.

export const USERNAME_RE = /^[a-zA-Z0-9]+$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const URL_RE = /^https?:\/\/.+/i;

export interface FormValues {
  userName: string;
  email: string;
  homePage: string;
  text: string;
  captchaText: string;
}

export type FormErrors = Partial<Record<keyof FormValues, string>>;

export function validateForm(v: FormValues): FormErrors {
  const errors: FormErrors = {};

  if (!v.userName.trim()) errors.userName = "User Name is required.";
  else if (!USERNAME_RE.test(v.userName))
    errors.userName = "Only Latin letters and digits are allowed.";

  if (!v.email.trim()) errors.email = "E-mail is required.";
  else if (!EMAIL_RE.test(v.email)) errors.email = "Enter a valid e-mail.";

  if (v.homePage.trim() && !URL_RE.test(v.homePage.trim()))
    errors.homePage = "Home page must be a valid http(s) URL.";

  if (!v.text.trim()) errors.text = "Message text is required.";

  if (!v.captchaText.trim()) errors.captchaText = "Please solve the CAPTCHA.";

  return errors;
}

export const MAX_TEXT_FILE_BYTES = 100 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif"];

/** Returns an error string if the chosen file is not acceptable, else null. */
export function validateFile(file: File): string | null {
  const isImage = ALLOWED_IMAGE_TYPES.includes(file.type);
  const isText =
    file.type === "text/plain" || file.name.toLowerCase().endsWith(".txt");

  if (!isImage && !isText)
    return "Allowed files: JPG, GIF, PNG images or a TXT text file.";

  if (isText && file.size > MAX_TEXT_FILE_BYTES)
    return "Text file must be 100 KB or smaller.";

  return null;
}
