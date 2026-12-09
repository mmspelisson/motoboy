interface Stop {
  title: string;
  street: string;
  number: string;
  complement?: string;
}

const line = (s: Stop) => `${s.title} – ${s.street}, ${s.number}${s.complement ? `, ${s.complement}` : ''}`;

export function RouteCard({ from, to }: { from: Stop; to: Stop }) {
  return (
    <div className="route">
      <p>
        <span className="pin a">A</span>
        <span>{line(from)}</span>
      </p>
      <div className="dash" />
      <p>
        <span className="pin b">B</span>
        <span>{line(to)}</span>
      </p>
    </div>
  );
}
