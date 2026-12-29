import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { inr, range, spaceLabel } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { installerInbox } from "@/lib/services/quotes";
import { RespondForm } from "@/components/project/RespondForm";

export const metadata: Metadata = { title: "Quote requests" };

export default async function InstallerInbox() {
  const user = await requireUser("/installer");
  if (user.role !== "installer") redirect("/dashboard");
  const requests = await installerInbox(user.id);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-4xl">Quote requests</h1>
        <p className="mt-1 text-muted">
          Homeowners who want their plan installed. Their phone number shows once you send a quote.
        </p>
      </div>
      {requests.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line-strong px-8 py-14 text-muted">
          No open requests right now. New ones appear here as homeowners ask.
        </p>
      ) : (
        <ul className="flex flex-col gap-6">
          {requests.map((r) => {
            const p = r.project;
            const pots = p.plan.items.reduce((n, i) => n + i.count, 0);
            return (
              <li key={r.id} className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg">
                      {spaceLabel[p.spaceType]} in {p.placeName.split(",")[0]}, {p.areaM2.toFixed(0)} m²
                    </h2>
                    <p className="text-sm text-muted">
                      For {r.requester.name}. {pots} pots, plan estimate {inr(p.plan.totalCostInr)}, budget {inr(p.budgetInr)}.
                      {r.competing ? ` ${r.competing} other quote${r.competing > 1 ? "s" : ""} sent.` : ""}
                    </p>
                  </div>
                  <p className="text-sm text-cool tabular">Floor {range(p.plan.cooling.surfaceDropC, " °C")} cooler</p>
                </div>
                <details>
                  <summary className="cursor-pointer text-sm text-muted hover:text-ink">Plant list</summary>
                  <ul className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                    {p.plan.items.map((it) => (
                      <li key={it.speciesId}>
                        {it.name} <span className="text-faint">× {it.count}</span>
                      </li>
                    ))}
                  </ul>
                </details>
                {r.note ? <p className="border-l-2 border-line-strong pl-3 text-sm text-muted">{r.note}</p> : null}
                {r.mine ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
                    <span>
                      You quoted <span className="tabular">{inr(r.mine.priceInr)}</span> for {r.mine.timelineDays} days.
                    </span>
                    <span>
                      Call <a href={`tel:${r.contactPhone}`} className="text-cool hover:underline">{r.contactPhone}</a>
                    </span>
                  </div>
                ) : (
                  <div className="border-t border-line pt-4">
                    <RespondForm requestId={r.id} suggestedPrice={p.plan.totalCostInr} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
