"use client";

import { useState, useTransition } from "react";
import { Scanner } from "@/components/scanner";
import { returnAction, type CirculationResult } from "../circulation-actions";
import { ResultList } from "../emprestar/lend-flow";

export function ReturnFlow() {
  const [results, setResults] = useState<CirculationResult[]>([]);
  const [pending, startTransition] = useTransition();

  function onCode(text: string) {
    startTransition(async () => {
      const r = await returnAction(text);
      setResults((prev) => [r, ...prev]);
    });
  }

  return (
    <div className="space-y-4">
      <Scanner onCode={onCode} busy={pending} />
      <ResultList results={results} />
    </div>
  );
}
