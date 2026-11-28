// A label plus a text input. Any extra props (value, onChange, type, ...) go to the input.
export default function Field({ id, label, hint, className = "", ...inputProps }) {
    return (
      <div className={`field ${className}`.trim()}>
        <label htmlFor={id}>{label}</label>
        <input id={id} name={id} className="input" {...inputProps} />
        {hint && <span className="hint">{hint}</span>}
      </div>
    );
  }