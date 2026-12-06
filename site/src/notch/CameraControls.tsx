// What PoppyCamera draws over the live picture (PoppyCamera/CameraView.swift's CameraOverlay):
// size left, close right on top; timer, flash, the shutter and more on the bottom. The glass
// material SwiftUI draws there doesn't render off-screen, so this redraws the same layout in CSS,
// over the rendered picture's own rounded rect.

const Minus = () => <svg viewBox="0 0 16 16"><line x1="3.5" y1="8" x2="12.5" y2="8" /></svg>;
const Plus = () => <svg viewBox="0 0 16 16"><line x1="3.5" y1="8" x2="12.5" y2="8" /><line x1="8" y1="3.5" x2="8" y2="12.5" /></svg>;
const Close = () => <svg viewBox="0 0 16 16"><line x1="4" y1="4" x2="12" y2="12" /><line x1="12" y1="4" x2="4" y2="12" /></svg>;
const Timer = () => (
  <svg viewBox="0 0 16 16">
    <line x1="6" y1="1.6" x2="10" y2="1.6" />
    <circle cx="8" cy="9" r="5.6" />
    <line x1="8" y1="9" x2="8" y2="5.6" />
  </svg>
);
// A wider waist than a true bolt, so the shape still reads at this size instead of blurring into a blob.
const Bolt = () => <svg viewBox="0 0 16 16"><path d="M9.4 1.4 3.6 9h3.7l-1.3 5.6 6.4-7.9H8.9Z" /></svg>;
const More = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" stroke="none">
    <circle cx="3.2" cy="8" r="1.3" /><circle cx="8" cy="8" r="1.3" /><circle cx="12.8" cy="8" r="1.3" />
  </svg>
);

export function CameraControls() {
  return (
    <div className="cam-controls" aria-hidden="true">
      <div className="cam-row cam-row-top">
        <span className="cam-size">
          <i><Minus /></i>
          <i className="cam-size-split" />
          <i><Plus /></i>
        </span>
        <i className="cam-btn"><Close /></i>
      </div>
      <div className="cam-row cam-row-bottom">
        <span className="cam-group">
          <i className="cam-btn"><Timer /></i>
          <i className="cam-btn cam-flash"><Bolt /></i>
        </span>
        <span className="cam-shutter" />
        <i className="cam-btn cam-more"><More /></i>
      </div>
    </div>
  );
}
