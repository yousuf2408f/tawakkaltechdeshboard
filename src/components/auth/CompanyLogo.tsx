export function CompanyLogo() {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-lg shadow-brand-500/30">
        <svg
          className="h-8 w-8 text-white"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 7h6m-6 4h6m-6 4h4M5 5h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z"
          />
        </svg>
      </div>
      <div className="text-center">
        <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          Tawakkal Tech
        </h1>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Accounting Management
        </p>
      </div>
    </div>
  );
}
