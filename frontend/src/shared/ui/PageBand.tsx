import type { ReactNode } from "react";

interface PageBandProps {
  children: ReactNode;
  /** A short band doesn't leave room for panels to overlap it (the pipeline board sits below). */
  short?: boolean;
}

/** The Midnight band under the top bar, holding the page title and key figures. */
export function PageBand({ children, short }: PageBandProps) {
  return (
    <section className={`band ${short ? "short" : ""}`.trim()}>
      <div className="band-in">{children}</div>
    </section>
  );
}

interface BandTitleProps {
  title: string;
  sub?: ReactNode;
  tools?: ReactNode;
}

export function BandTitle({ title, sub, tools }: BandTitleProps) {
  return (
    <div className="band-row">
      <div>
        <h1>{title}</h1>
        {sub && <div className="band-sub">{sub}</div>}
      </div>
      {tools && <div className="band-tools">{tools}</div>}
    </div>
  );
}
