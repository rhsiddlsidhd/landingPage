"use client";

import { type ReactNode, useState } from "react";
import { classifyShareOutcome } from "./share-action";

const statusText = {
  complete: "공유 완료",
  cancelled: "",
  copy: "",
  "copy-failed": "링크를 복사하지 못했어요.",
};

export function ShareActions({
  title,
  url,
  children,
}: {
  title: string;
  url: string;
  children: ReactNode;
}) {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function handleShare() {
    if (pending) return;

    setMessage("");
    setPending(true);
    const canShare = typeof navigator.share === "function";
    let result: ReturnType<typeof classifyShareOutcome> = "copy";

    try {
      if (canShare) {
        try {
          await navigator.share({ title, url });
          result = classifyShareOutcome("share", { ok: true });
        } catch (error) {
          result = classifyShareOutcome("share", { ok: false, error });
        }
      }

      if (result === "copy") {
        try {
          await navigator.clipboard.writeText(url);
          result = classifyShareOutcome("copy", { ok: true });
        } catch (error) {
          result = classifyShareOutcome("copy", { ok: false, error });
        }
      }

      setMessage(statusText[result]);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-3">
        {children}
        <button
          type="button"
          aria-disabled={pending}
          onClick={handleShare}
          className="inline-flex min-h-11 min-w-11 items-center rounded-lg bg-lime px-4 font-semibold text-ink hover:bg-lime/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime active:bg-lime/80 aria-disabled:cursor-wait aria-disabled:opacity-60"
        >
          공유하기
        </button>
      </div>
      <p
        aria-live="polite"
        className="mt-2 min-h-6 leading-6 text-dark-secondary"
      >
        {message}
      </p>
    </div>
  );
}
