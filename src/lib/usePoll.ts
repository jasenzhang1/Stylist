"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "./client";

/** Fetch JSON, refetch on demand, and keep polling while `shouldPoll(data)` is true. */
export function usePoll<T>(url: string, shouldPoll: (data: T) => boolean, intervalMs = 2500) {
  const [data, setData] = useState<T | undefined>();
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      setData(await api<T>(url));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [url]);

  useEffect(() => {
    let live = true;
    api<T>(url).then(
      (d) => live && (setData(d), setError("")),
      (e: Error) => live && setError(e.message),
    );
    return () => {
      live = false;
    };
  }, [url]);

  const polling = data !== undefined && shouldPoll(data);
  useEffect(() => {
    if (!polling) return;
    const t = setInterval(() => void reload(), intervalMs);
    return () => clearInterval(t);
  }, [polling, reload, intervalMs]);

  return { data, error, reload, setData };
}
