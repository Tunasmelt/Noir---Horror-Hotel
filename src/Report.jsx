import { useRef } from "react";
function download(report) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "NOIR-performance.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Report({ report }) {
  const ref = useRef();
  if (!report) return null;
  const { frames: f, inputAck, areas } = report;
  return (
    <>
      <button className="openReport" onClick={() => ref.current.showModal()}>
        View performance report
      </button>
      <dialog
        className="profileSheet"
        ref={ref}
        aria-label="Performance report"
      >
        <small>THE HOLLOW HOTEL　 /　{report.quality}</small>
        <h2>Performance report</h2>
        <p>
          {report.mode} · {report.role} · {report.seats}{" "}
          {report.seats === 1 ? "seat" : "seats"} · {f.seconds} s sampled
        </p>
        <div className="figures">
          <span>
            <b>{f.fps}</b>Average FPS
          </span>
          <span>
            <b>{f.p90Ms} ms</b>Frame p90
          </span>
          <span>
            <b>{f.over50}</b>Over 50 ms
          </span>
        </div>
        <p>
          First render　{report.preparedMs} ms
          {inputAck.samples > 0 && <>　·　Input ack p90　{inputAck.p90Ms} ms</>}
        </p>
        {report.round && (
          <p>
            {report.round.result} · {report.round.elapsedSeconds} s · Captures{" "}
            {report.round.captures} · Rescues {report.round.rescues} · Escaped{" "}
            {report.round.escaped}/{report.round.investigators}
          </p>
        )}
        <table>
          <thead>
            <tr>
              <th>{report.benchmark ? "Lighting" : "Area"}</th>
              <th>Frames</th>
              <th>FPS</th>
              <th>p90</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(areas).map(([name, row]) => (
              <tr key={name}>
                <td>{name}</td>
                <td>{row.samples}</td>
                <td>{row.fps}</td>
                <td>{row.p90Ms} ms</td>
              </tr>
            ))}
          </tbody>
        </table>
        {report.benchmark && (
          <>
            <p>
              Six scripted roles · {report.width} × {report.height} fixed
              resolution
            </p>
            <table>
              <thead>
                <tr>
                  <th>GPU averages</th>
                  <th>Hotel</th>
                  <th>Hands</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(report.benchmark).map(([stage, gpu]) => (
                  <tr key={stage}>
                    <td>{stage}</td>
                    {gpu.samples ? (
                      <>
                        <td>{gpu.worldMs} ms</td>
                        <td>{gpu.handsMs} ms</td>
                      </>
                    ) : (
                      <td colSpan={2}>
                        {gpu.status === "unavailable"
                          ? "Unavailable"
                          : "No samples"}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        {f.work && (
          <details className="workload">
            <summary>Rendering and active time</summary>
            <p>
              Average frame · {f.work.meanCalls.toLocaleString()} draw calls ·{" "}
              {f.work.meanTriangles.toLocaleString()} triangles
            </p>
            {!report.benchmark && (
              <p data-testid="gpu-cost">
                {report.gpu?.samples ? (
                  <>
                    GPU averages · {report.gpu.samples} frames
                    <br />
                    Hotel and shadows {report.gpu.worldMs} ms · Hands{" "}
                    {report.gpu.handsMs} ms
                  </>
                ) : report.gpu?.status === "unavailable" ? (
                  "GPU timing unavailable in this browser."
                ) : (
                  "No valid GPU readings yet."
                )}
              </p>
            )}
            <table>
              <thead>
                <tr>
                  <th>Minutes</th>
                  <th>FPS</th>
                  <th>p90</th>
                  <th>Draw calls</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(report.activeMinutes)
                  .filter(([, row]) => row.samples)
                  .map(([time, row]) => (
                    <tr key={time}>
                      <td>{time}</td>
                      <td>{row.fps}</td>
                      <td>{row.p90Ms} ms</td>
                      <td>{row.work?.meanCalls}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
            <p>
              Counts include the hotel, shadows and first-person hands. Paused
              time is excluded.
            </p>
          </details>
        )}
        <p>
          90% of sampled frames took at most the p90 time. Lower is better. This
          report stays on your device.
        </p>
        <div className="reportActions">
          <button className="gold" onClick={() => download(report)}>
            Save JSON
          </button>
          <button onClick={() => ref.current.close()}>Close</button>
        </div>
      </dialog>
    </>
  );
}
