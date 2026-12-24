import { formatElapsed } from "./roundDebrief.js";

function save(debrief) {
  const href = URL.createObjectURL(new Blob(
    [JSON.stringify(debrief, null, 2)],
    { type: "application/json" },
  ));
  const link = document.createElement("a");
  link.href = href;
  link.download = "NOIR-round.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export function RoundDebrief({ debrief }) {
  if (!debrief) return null;
  const { round, players } = debrief;
  const interrupted = round.result === "Interrupted";
  const facts = [
    ["Records", round.records + "/3"],
    ["Radio", round.transmitted ? "Sent" : "Not sent"],
    ["Escaped", round.escaped + "/" + round.investigators],
    ["Captures", round.captures],
    ["Rescues", round.rescues],
    ["Time", formatElapsed(round.elapsedSeconds)],
  ];
  return (
    <div className="debrief" aria-label="Round debrief">
      <small>{debrief.mode==="bots"?"Bot match debrief":debrief.mode==="mixed"?"Mixed match debrief":"Round debrief"} · {players} players{debrief.mode==="mixed"?" · "+debrief.bots+" AI":""}</small>
      <h3>{interrupted ? "Round interrupted" : round.result}</h3>
      {interrupted && <p>Not counted as a win for either side.</p>}
      <dl className="debriefFacts">
        {facts.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <button className="debriefExport" onClick={() => save(debrief)}>
        Download round JSON
      </button>
      <p className="debriefPrivacy">Anonymous team totals only. Saved on your device.</p>
    </div>
  );
}
