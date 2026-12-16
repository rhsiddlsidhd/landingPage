function LogoMark() {
  return (
    <svg
      aria-hidden="true"
      width="32"
      height="32"
      viewBox="0 0 24 24"
      className="text-lime"
    >
      <path
        fill="currentColor"
        fillRule="nonzero"
        d="M12 0H22A2 2 0 0 1 24 2V22A2 2 0 0 1 22 24H2A2 2 0 0 1 0 22V12A2 2 0 0 1 2 10H10V2A2 2 0 0 1 12 0Z"
      />
      <rect x="5" y="5" width="3" height="3" fill="currentColor" />
      <rect x="0" y="5" width="3" height="3" fill="currentColor" />
      <rect x="5" y="0" width="3" height="3" fill="currentColor" />
    </svg>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 h-(--site-header-height) bg-ink">
      <div className="mx-auto flex h-full max-w-[43rem] items-center px-6 md:max-w-[75rem]">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Plain anchor keeps the header free of client JS; a full reload on logo click is accepted (Link measured +2.6KB on /). */}
        <a
          href="/"
          aria-label="AI와 일자리 홈"
          className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-sm hover:bg-paper/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime active:bg-paper/20"
        >
          <LogoMark />
        </a>
      </div>
      <div
        aria-hidden="true"
        className="site-header-progress absolute inset-x-0 bottom-0 h-0.5 origin-left bg-lime"
      />
    </header>
  );
}
