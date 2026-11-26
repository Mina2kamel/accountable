import { CloudOff } from "lucide-react";
import type { ReactNode } from "react";

import { SERVER_DOWN_MESSAGE, errorMessage, isServerDown } from "../api/client";

export function ServerDown() {
  return (
    <div className="server-down" role="alert">
      <CloudOff size={22} aria-hidden />
      <div>
        <strong>{SERVER_DOWN_MESSAGE}</strong>
        <p>
          Is <code className="mono">npm run dev</code> still running?
        </p>
      </div>
    </div>
  );
}

interface LoadStateProps {
  isPending: boolean;
  error: unknown;
  children: () => ReactNode;
}

/** Shows loading, "Can't reach Accountable's server", another error, or the content. */
export function LoadState({ isPending, error, children }: LoadStateProps) {
  if (error) {
    if (isServerDown(error)) return <ServerDown />;
    return (
      <div className="server-down" role="alert">
        <div>
          <strong>{errorMessage(error)}</strong>
        </div>
      </div>
    );
  }
  if (isPending) return <p className="loading">Loading…</p>;
  return <>{children()}</>;
}
