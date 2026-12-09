export const Spinner = () => <span className="spin" aria-hidden="true" />;

export function FullScreenMessage({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="center-msg">
      <h2>{title}</h2>
      {text && <p className="sub">{text}</p>}
      {children}
    </div>
  );
}
