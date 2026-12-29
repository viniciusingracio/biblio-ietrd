"use client";

import { useState, useTransition } from "react";
import { CopyChoices } from "@/components/copy-choices";
import { Scanner } from "@/components/scanner";
import { returnAction, type ChooseCopy, type CirculationResult } from "../circulation-actions";
import { ResultList } from "../emprestar/lend-flow";

export function ReturnFlow() {
  const [results, setResults] = useState<CirculationResult[]>([]);
  const [choose, setChoose] = useState<ChooseCopy | null>(null);
  const [pending, startTransition] = useTransition();

  function onCode(text: string) {
    setChoose(null);
    startTransition(async () => {
      const r = await returnAction(text);
      if (r.ok === "choose") {
        setChoose(r);
        return;
      }
      setResults((prev) => [r, ...prev]);
    });
  }

  return (
    <div className="space-y-4">
      <Scanner onCode={onCode} busy={pending} />
      {choose && <CopyChoices data={choose} onPick={onCode} onCancel={() => setChoose(null)} busy={pending} />}
      <ResultList results={results} />
    </div>
  );
}
