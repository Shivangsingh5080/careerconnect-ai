// A filled circle joined to a hollow one: talent meeting opportunity.
export default function Brand({ size = 32 }) {
    return (
      <span className="brand">
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
          <rect width="32" height="32" rx="9" fill="#F4A81D" />
          <circle cx="11" cy="16" r="4" fill="#0F1B33" />
          <circle cx="22" cy="16" r="4" fill="none" stroke="#0F1B33" strokeWidth="2.4" />
          <path d="M15 16h3" stroke="#0F1B33" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
        <span>CareerConnect AI</span>
      </span>
    );
  }