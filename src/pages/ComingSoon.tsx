export function ComingSoon({ title, step }: { title: string; step: string }) {
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">{title}</h1>
      <div className="rounded-3xl bg-card p-6 text-center text-muted">
        <p className="text-3xl">🚧</p>
        <p className="mt-2">Arrive à l'étape « {step} ».</p>
      </div>
    </>
  );
}
