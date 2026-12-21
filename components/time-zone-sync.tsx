"use client";

import { useEffect } from "react";
import { setTimeZone } from "@/app/actions/notes";

/** Sends the browser's time zone once, so streak days follow the learner's calendar. */
export function TimeZoneSync({ current }: { current: string }) {
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && tz !== current) void setTimeZone(tz);
  }, [current]);
  return null;
}
