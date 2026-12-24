import { useState, useRef, useEffect } from "react";
import { snapshots } from "../shared/snapshots.js";
import { completedRound } from "./roundDebrief.js";

function close(session) {
  if (!session) return;
  clearTimeout(session.retry);
  clearInterval(session.watch);
  session.socket?.close(4004, "Leave");
}
// Keep the session object stable while replacing its transport. The 3D scene
// stays mounted throughout an interruption and the invite never holds a token.
export function useRoom() {
  const [room, setRoom] = useState(null),
    [error, setError] = useState("");
  const active = useRef(null);
  function leave() {
    const session = active.current;
    active.current = null;
    close(session);
    setRoom(null);
    history.replaceState(null, "", location.pathname + location.search);
  }
  useEffect(
    () => () => {
      const s = active.current;
      active.current = null;
      close(s);
    },
    [],
  );
  function join(code, create = false) {
    if (active.current) return;
    setError("");
    const url = new URL("/room/" + code, location.href);
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    const session = { history: snapshots(), code, epoch: 0 };
    active.current = session;
    setRoom({ code, connecting: true });
    function fail(message) {
      if (active.current !== session) return;
      active.current = null;
      close(session);
      setRoom(null);
      setError(message);
    }
    function connect(resuming) {
      if (active.current !== session) return;
      const socket = resuming
        ? new WebSocket(url, "resume." + session.data.token)
        : new WebSocket(url.href + (create ? "?create=1" : ""));
      session.socket = socket;
      session.last = Date.now();
      function current() {
        return active.current === session && session.socket === socket;
      }
      socket.onmessage = (e) => {
        if (!current()) return;
        const next = JSON.parse(e.data);
        session.last = Date.now();
        if (session.disconnected) {
          session.epoch++;
          session.history = snapshots();
        }
        session.disconnected = false;
        session.deadline = 0;
        if (next.s && !next.s.end && (!session.data?.s || session.data.s.end))
          session.loadingUntil = Date.now() + 90000;
        session.history.push(next.s, performance.now());
        if (session.meter) {
          if (next.paused || next.loading || document.hidden)
            session.meter.interrupt();
          else session.meter.ack(next.ack, performance.now());
        }
        session.data = next;
        const playing = !!next.s && !next.s.end;
        const status = {
          code,
          playing,
          host: next.host,
          count: next.count,
          fillBots: next.fillBots===true,
          difficulty: next.difficulty||"normal",
          startError: next.startError,
          bots: next.s?.players.filter(p=>p.bot).length||0,
          end: next.s?.end,
          debrief: completedRound(next.s, next.id),
          paused: next.paused,
          operatorPaused:next.operatorPaused===true,
        };
        const key = JSON.stringify(status);
        if (key !== session.key) {
          session.key = key;
          setRoom(status);
          if (location.hash !== "#" + code)
            history.replaceState(null, "", "#" + code);
        }
      };
      socket.onclose = (e) => {
        if (!current()) return;
        if ((e.code >= 4000 && e.code < 4010) || [4012,4013,4014,4015].includes(e.code))
          return fail(e.reason || "Room closed.");
        if (!session.data?.s || session.data.s.end)
          return fail("Connection lost. Rejoin the room.");
        session.deadline ||= Date.now() + 15000;
        if (Date.now() >= session.deadline)
          return fail("Reconnect window ended.");
        session.meter?.interrupt();
        session.disconnected = true;
        session.key = null;
        setRoom((prev) => ({ ...prev, disconnected: true }));
        if (!resuming) connect(true);
        else session.retry = setTimeout(() => connect(true), 500);
      };
    }
    connect(false);
    let checked = Date.now();
    session.watch = setInterval(() => {
      // After a rendering stall, let queued network messages run before
      // treating a late timer as proof of an outage.
      const now = Date.now(),
        late = now - checked > 2500;
      checked = now;
      if (late && session.socket.readyState === 1) {
        session.last = now;
        return;
      }
      if (session.deadline && Date.now() > session.deadline)
        return fail("Reconnect window ended.");
      if (
        now - session.last > (now < session.loadingUntil ? 30000 : 8000) &&
        session.socket.readyState < 2
      )
        session.socket.close(4011, "No updates");
    }, 1000);
  }
  function start() {
    const s = active.current?.socket;
    if (s?.readyState === 1)
      s.send(JSON.stringify({ start: true, prepare: true }));
  }
  function configureBots(fillBots,difficulty) {
    const s=active.current?.socket;
    if(s?.readyState===1)s.send(JSON.stringify({fillBots,difficulty}));
  }
  return { room, error, join, leave, start, configureBots, session: active.current };
}
