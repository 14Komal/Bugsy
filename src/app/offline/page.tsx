export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">You&apos;re offline</h1>
      <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
        This page hasn&apos;t been cached yet. Your dashboard and past submissions are
        available offline once you&apos;ve viewed them at least once online.
      </p>
    </div>
  );
}
