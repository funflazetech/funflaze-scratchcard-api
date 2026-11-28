"use client";

export function PortalToast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-16 z-50 flex justify-center px-4" role="status">
      <div className="rounded-full bg-portal-ink px-4 py-2 text-sm font-medium text-white shadow-lg">{message}</div>
    </div>
  );
}
