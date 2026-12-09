import React, { useEffect, useState } from "react";
import { AlertTriangle, Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";

const formatCount = (value) => (value ?? 0).toLocaleString();
const formatWhen = (value) => (value ? new Date(value).toLocaleString() : "—");

// How many times the installer has been downloaded, read from the site's own
// analytics: one event is reported every time a download button is clicked.
export default function DownloadTotals() {
  const [state, setState] = useState({ status: "loading", data: null, error: null });

  const load = () => {
    setState({ status: "loading", data: null, error: null });
    base44.functions
      .invoke("getInstallerDownloadStats", {})
      .then((res) => setState({ status: "ready", data: res.data, error: null }))
      .catch((error) =>
        setState({
          status: "error",
          data: null,
          error: error?.response?.data?.error || error.message || "Could not read the download count",
        })
      );
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold">Installer downloads</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Counted once each time someone clicks a download button on the site, from launch to now.
          </p>
        </div>
        <Button variant="outline" size="sm" className="gap-2" onClick={load} disabled={state.status === "loading"}>
          <RefreshCw className={`h-3.5 w-3.5 ${state.status === "loading" ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {state.status === "loading" && (
        <p className="mt-5 text-sm text-muted-foreground">Counting downloads…</p>
      )}

      {state.status === "error" && (
        <p className="mt-5 flex items-start gap-2 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {state.error}
        </p>
      )}

      {state.status === "ready" && state.data && (
        <>
          <div className="mt-5 flex flex-wrap items-end gap-4">
            <p className="font-heading text-4xl font-semibold tracking-tight">
              {formatCount(state.data.total)}
            </p>
            <span className="mb-1 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
              <Download className="h-4 w-4" />
              downloads in total
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Last 7 days</p>
              <p className="mt-1 font-mono text-lg">{formatCount(state.data.last7Days)}</p>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Last 30 days</p>
              <p className="mt-1 font-mono text-lg">{formatCount(state.data.last30Days)}</p>
            </div>
          </div>

          <p className="mt-3 text-xs text-muted-foreground">
            Read from Google Analytics at {formatWhen(state.data.checkedAt)}.
          </p>
        </>
      )}
    </section>
  );
}