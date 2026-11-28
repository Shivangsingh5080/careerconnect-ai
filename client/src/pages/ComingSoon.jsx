import PageHeader from "../components/PageHeader";

// Stand-in for dashboard sections that are built in the next parts of Step 7
export default function ComingSoon({ title }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="panel">
        <div className="empty">
          <h3>This page is not built yet</h3>
          <p>It is coming in the next part of the frontend. The data behind it already works in the backend.</p>
        </div>
      </div>
    </>
  );
}