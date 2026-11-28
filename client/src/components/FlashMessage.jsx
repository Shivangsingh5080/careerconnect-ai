// The container always exists so screen readers announce the message when it appears.
export default function FlashMessage({ flash }) {
    return (
      <div className="flash-slot" role="status" aria-live="polite">
        {flash && <span className={`flash flash-${flash.type}`}>{flash.text}</span>}
      </div>
    );
  }