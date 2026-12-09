import React, { useEffect, useState } from "react";
import { AlertTriangle, Download, ExternalLink, PackageCheck, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";

const formatDate = (value) => (value ? new Date(value).toLocaleString() : "—");
const formatSize = (bytes) => (bytes ? `${Math.round((bytes / 1048576) * 10) / 10} MB` : "—");

// The one stage the app can actually observe: the release that is live on
// GitHub right now, with the installer it serves.
export default function ReleasePanel() {
  const [state, setState] = useState({ status: "loading", data: null, error: null });

  const load = () => {
    setState({ status: "loading", data: null, error: null });
    base44.functions
      .invoke("getInstallerReleaseStatus", {})
      .then((res) => setState({ status: "ready", data: res.data, error: null }))
      .catch((error) =>
        setState({
          status: "error",
          data: null,
          error: error?.response?.data?.error || error.message || "Could not read the releases",
        })
      );
  };

  useEffect(() => {
    load();
  }, []);

  const latest = state.data?.latest;

  return (
    <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold">Published release</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Read live from GitHub when this page loaded, so this is the file people download today.
          </p>
        </div>
        <Button variant="outline" size="sm" className="gap-2" onClick={load} disabled={state.status === "loading"}>
          <RefreshCw className={`h-3.5 w-3.5 ${state.status === "loading" ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {state.status === "loading" && (
        <p className="mt-5 text-sm text-muted-foreground">Reading the latest release…</p>
      )}

      {state.status === "error" && (
        <p className="mt-5 flex items-start gap-2 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {state.error}
        </p>
      )}

      {state.status === "ready" && !state.data?.found && (
        <p className="mt-5 text-sm text-muted-foreground">
          No release has been published yet, so there is no installer to download.
        </p>
      )}

      {state.status === "ready" && latest && (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-secure/30 bg-secure/10 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-secure">
              <PackageCheck className="h-3.5 w-3.5" />
              {latest.tag}
            </span>
            {latest.draft && <span className="text-xs text-muted-foreground">Draft, not public yet</span>}
            {latest.prerelease && <span className="text-xs text-muted-foreground">Pre-release</span>}
            <span className="text-xs text-muted-foreground">Published {formatDate(latest.publishedAt)}</span>
          </div>

          {latest.asset ? (
            <div className="mt-4 grid gap-3 rounded-lg border border-border bg-muted/30 p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">File</p>
                <p className="mt-1 font-mono text-sm">{latest.asset.name}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Size</p>
                <p className="mt-1 font-mono text-sm">{formatSize(latest.asset.sizeBytes)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Downloads</p>
                <p className="mt-1 font-mono text-sm">{latest.asset.downloadCount.toLocaleString()}</p>
              </div>
              <div className="sm:col-span-3">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Installer last replaced</p>
                <p className="mt-1 text-sm">{formatDate(latest.asset.uploadedAt)}</p>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              This release has no installer attached yet.
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <a
              href={latest.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand underline-offset-4 hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open the release
            </a>
            {latest.asset && (
              <a
                href={latest.asset.downloadUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-brand underline-offset-4 hover:underline"
              >
                <Download className="h-3.5 w-3.5" />
                Download the installer
              </a>
            )}
          </div>

          {state.data.recent.length > 1 && (
            <div className="mt-6">
              <h3 className="font-heading text-sm font-semibold">Earlier releases</h3>
              <ul className="mt-3 divide-y divide-border">
                {state.data.recent.slice(1).map((release) => (
                  <li key={release.tag} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span className="font-mono text-xs">{release.tag}</span>
                    <span className="text-xs text-muted-foreground">{formatDate(release.publishedAt)}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {formatSize(release.asset?.sizeBytes)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}