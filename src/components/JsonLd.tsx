export function JsonLd({ data }: { data: unknown[] }) {
  if (!data || data.length === 0) return null;

  return (
    <>
      {data.map((item, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(item) }}
        />
      ))}
    </>
  );
}
