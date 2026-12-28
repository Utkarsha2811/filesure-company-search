export function Footer() {
  return (
    <footer className="mt-14 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          Built as a take-home engineering submission for{' '}
          <span className="font-medium text-slate-700">FileSure</span>. Not an official production service.
        </p>
        <p>Dataset: 600 fictional Indian companies provided in the assignment CSV.</p>
      </div>
    </footer>
  );
}
