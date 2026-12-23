export default function LoadingSpinner() {
  return (
    <div role="status" aria-label="Yuklanmoqda" className="grid min-h-screen place-items-center">
      <span className="h-10 w-10 animate-spin rounded-full border-4 border-line border-t-accent" />
    </div>
  );
}
