import { useCallback, useEffect, useState } from "react";

// query must be a stable function (declare it outside the component).
export function useRows(query) {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    const res = await query();
    if (res.error) setError(res.error.message);
    else setRows(res.data);
  }, [query]);

  useEffect(() => {
    reload();
  }, [reload]);

  const act = async (request) => {
    setError("");
    const res = await request;
    if (res.error) setError(res.error.message);
    else await reload();
    return !res.error;
  };

  return { rows, error, act, reload };
}

// Temporary refresh until Realtime (Phase 8).
export function usePoll(reload, ms = 10000) {
  useEffect(() => {
    const id = setInterval(reload, ms);
    return () => clearInterval(id);
  }, [reload, ms]);
}
