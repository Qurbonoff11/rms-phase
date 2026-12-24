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
