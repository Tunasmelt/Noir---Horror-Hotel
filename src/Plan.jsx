import { useEffect, useState, useRef } from "react";
export function Plan({ back }) {
  const [zoom, setZoom] = useState(false);
  const sheet = useRef();
  useEffect(() => {
    const close = (e) => {
      if (e.key === "Escape") back();
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [back]);
  return (
    <main className="floorplan">
      <div className="planBar">
        <button onClick={back} autoFocus>
          Back
        </button>
        <button
          aria-pressed={zoom}
          onClick={() => {
            sheet.current.scrollTo(0, 0);
            setZoom(!zoom);
          }}
        >
          {zoom ? "Fit plan" : "Zoom in"}
        </button>
      </div>
      <div
        className="planSheet"
        ref={sheet}
        tabIndex={0}
        aria-label="Hotel plan"
        role="region"
      >
        <img
          className={zoom ? "enlarged" : ""}
          alt="Hollow Hotel floor plan. From Room 101, cross North Arcade or pass through Rooms 103 and 104, Winter Salon and Laundry to reach Security. Left lift to the basement. Right lift to the rooftop. Both return to reception. Two exits in the courtyard."
          src="/plan.svg"
        />
      </div>
    </main>
  );
}
