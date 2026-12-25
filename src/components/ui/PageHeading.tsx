export interface PageHeadingProps {
  title: string;
  eyebrow?: string;
  subtitle?: string;
}

export function PageHeading({ title, eyebrow, subtitle }: PageHeadingProps) {
  return (
    <div className="mb-6">
      {eyebrow && <p className="mb-2 text-eyebrow font-bold text-green uppercase">{eyebrow}</p>}
      <h1 className="text-title font-semibold">{title}</h1>
      {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
    </div>
  );
}
