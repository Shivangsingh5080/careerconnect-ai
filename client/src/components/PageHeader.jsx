import { useEffect } from "react";

export default function PageHeader({ title, subtitle, children }) {
  // The browser tab shows which page you are on, and goes back to the plain name when you leave
  useEffect(() => {
    document.title = `${title} | CareerConnect AI`;
    return () => {
      document.title = "CareerConnect AI";
    };
  }, [title]);

  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}