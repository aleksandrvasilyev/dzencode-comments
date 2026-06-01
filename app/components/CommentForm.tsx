import { useEffect, useRef, useState } from "react";
import {
  createComment,
  fetchCaptcha,
  previewComment,
  type Captcha,
  type PreviewResult,
} from "../lib/api";
import {
  validateFile,
  validateForm,
  type FormErrors,
  type FormValues,
} from "../lib/validation";

const EMPTY: FormValues = {
  userName: "",
  email: "",
  homePage: "",
  text: "",
  captchaText: "",
};

interface CommentFormProps {
  parentId?: number;
  onSuccess: () => void;
  onCancel?: () => void;
}

interface TagButton {
  label: string;
  open: string;
  close: string;
}

const TAG_BUTTONS: TagButton[] = [
  { label: "i", open: "<i>", close: "</i>" },
  { label: "strong", open: "<strong>", close: "</strong>" },
  { label: "code", open: "<code>", close: "</code>" },
  { label: "a", open: '<a href="" title="">', close: "</a>" },
];

export function CommentForm({ parentId, onSuccess, onCancel }: CommentFormProps) {
  const [values, setValues] = useState<FormValues>(EMPTY);
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [captcha, setCaptcha] = useState<Captcha | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const refreshCaptcha = () => {
    fetchCaptcha()
      .then(setCaptcha)
      .catch(() => setCaptcha(null));
  };

  useEffect(refreshCaptcha, []);

  const update = (key: keyof FormValues, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  /** Wraps the current textarea selection with the chosen tag pair. */
  const insertTag = (tag: TagButton) => {
    const el = textRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const selected = value.slice(s, e);
    const next =
      value.slice(0, s) + tag.open + selected + tag.close + value.slice(e);
    update("text", next);
    setPreview(null);
    requestAnimationFrame(() => {
      el.focus();
      const caret = s + tag.open.length + selected.length;
      el.setSelectionRange(caret, caret);
    });
  };

  const onPickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] ?? null;
    if (!picked) {
      setFile(null);
      setFileError(null);
      return;
    }
    const err = validateFile(picked);
    setFileError(err);
    setFile(err ? null : picked);
  };

  const runPreview = async () => {
    try {
      setPreview(await previewComment(values.text));
    } catch (err) {
      setPreview({
        valid: false,
        error: err instanceof Error ? err.message : "Preview failed.",
        html: "",
      });
    }
  };

  const reset = () => {
    setValues(EMPTY);
    setPreview(null);
    setFile(null);
    setFileError(null);
    if (fileRef.current) fileRef.current.value = "";
    refreshCaptcha();
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const found = validateForm(values);
    setErrors(found);
    if (Object.keys(found).length > 0 || fileError) return;
    if (!captcha) {
      setServerError("CAPTCHA is not loaded. Please refresh it.");
      return;
    }

    const form = new FormData();
    form.set("userName", values.userName.trim());
    form.set("email", values.email.trim());
    if (values.homePage.trim()) form.set("homePage", values.homePage.trim());
    form.set("text", values.text);
    form.set("captchaToken", captcha.token);
    form.set("captchaText", values.captchaText.trim());
    if (parentId) form.set("parentId", String(parentId));
    if (file) form.set("file", file);

    setSubmitting(true);
    try {
      await createComment(form);
      reset();
      onSuccess();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Submit failed.");
      refreshCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="User Name *" error={errors.userName}>
          <input
            value={values.userName}
            onChange={(e) => update("userName", e.target.value)}
            className={inputCls(errors.userName)}
            placeholder="JohnDoe42"
          />
        </Field>
        <Field label="E-mail *" error={errors.email}>
          <input
            type="email"
            value={values.email}
            onChange={(e) => update("email", e.target.value)}
            className={inputCls(errors.email)}
            placeholder="john@example.com"
          />
        </Field>
        <Field label="Home page" error={errors.homePage}>
          <input
            value={values.homePage}
            onChange={(e) => update("homePage", e.target.value)}
            className={inputCls(errors.homePage)}
            placeholder="https://example.com"
          />
        </Field>
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between">
          <label className="text-sm font-medium text-slate-700">Text *</label>
          <div className="flex gap-1">
            {TAG_BUTTONS.map((tag) => (
              <button
                key={tag.label}
                type="button"
                onClick={() => insertTag(tag)}
                className="rounded border border-slate-300 px-2 py-0.5 font-mono text-xs text-slate-700 hover:bg-slate-100"
                title={`Insert <${tag.label}> tag`}
              >
                [{tag.label}]
              </button>
            ))}
          </div>
        </div>
        <textarea
          ref={textRef}
          value={values.text}
          onChange={(e) => {
            update("text", e.target.value);
            setPreview(null);
          }}
          rows={4}
          className={inputCls(errors.text)}
          placeholder="Write your message. Allowed tags: <a>, <code>, <i>, <strong>"
        />
        {errors.text && <ErrorText>{errors.text}</ErrorText>}
        <p className="mt-1 text-xs text-slate-400">
          Allowed HTML: <code>&lt;a href title&gt;</code>,{" "}
          <code>&lt;code&gt;</code>, <code>&lt;i&gt;</code>,{" "}
          <code>&lt;strong&gt;</code>
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          Attachment (image ≤ 320×240 or .txt ≤ 100 KB)
        </label>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/gif,.txt,text/plain"
          onChange={onPickFile}
          className="block w-full text-sm text-slate-600 file:mr-3 file:rounded file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-slate-200"
        />
        {fileError && <ErrorText>{fileError}</ErrorText>}
        {file && !fileError && (
          <p className="mt-1 text-xs text-emerald-600">Attached: {file.name}</p>
        )}
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <Field label="CAPTCHA *" error={errors.captchaText}>
          <input
            value={values.captchaText}
            onChange={(e) => update("captchaText", e.target.value)}
            className={inputCls(errors.captchaText)}
            placeholder="Type the characters"
            autoComplete="off"
          />
        </Field>
        <div className="flex items-center gap-2">
          <span
            className="inline-flex h-[50px] items-center overflow-hidden rounded border border-slate-200 bg-slate-50"
            // svg-captcha returns a trusted, server-generated SVG image
            dangerouslySetInnerHTML={{ __html: captcha?.image ?? "" }}
          />
          <button
            type="button"
            onClick={refreshCaptcha}
            className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
            title="Refresh CAPTCHA"
          >
            ↻
          </button>
        </div>
      </div>

      {preview && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Preview
          </div>
          {preview.valid ? (
            <div
              className="comment-body text-sm text-slate-800"
              dangerouslySetInnerHTML={{ __html: preview.html }}
            />
          ) : (
            <ErrorText>{preview.error}</ErrorText>
          )}
        </div>
      )}

      {serverError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {submitting ? "Sending…" : parentId ? "Reply" : "Add comment"}
        </button>
        <button
          type="button"
          onClick={runPreview}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Preview
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function inputCls(error?: string): string {
  return `w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-200 ${
    error ? "border-red-400" : "border-slate-300"
  }`;
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-[180px] flex-1">
      <label className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}

function ErrorText({ children }: { children: React.ReactNode }) {
  return <p className="mt-1 text-xs text-red-600">{children}</p>;
}
