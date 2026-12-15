"use client";

import { useState } from "react";
import { getShareAction } from "./share-action";

const statusText: Partial<Record<ReturnType<typeof getShareAction>, string>> = {
  complete: "공유 완료",
  "share-failed": "공유하지 못했어요.",
  "copy-failed": "링크를 복사하지 못했어요.",
};

export function ShareButton({ title, url }: { title: string; url: string }) {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function handleShare() {
    setMessage("");
    setPending(true);
    const canShare = typeof navigator.share === "function";

    try {
      if (getShareAction(canShare) === "share") {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
      }
      setMessage(statusText[getShareAction(canShare, { ok: true })] ?? "");
    } catch (error) {
      setMessage(
        statusText[getShareAction(canShare, { ok: false, error })] ?? "",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3">
      <button
        type="button"
        disabled={pending}
        onClick={handleShare}
        className="inline-flex min-h-11 min-w-11 items-center rounded-lg bg-lime px-4 font-semibold text-ink hover:bg-lime/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime active:bg-lime/80"
      >
        공유하기
      </button>
      <span aria-live="polite" className="text-dark-secondary">
        {message}
      </span>
    </div>
  );
}
