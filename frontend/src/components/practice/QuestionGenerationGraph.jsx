import "./practice.css";
import "./generation-graph.css";

function Step({ id, label, progress }) {
  const state = progress[id] || "pending";
  return <div className={`generation-step flow-node is-${state}`} aria-label={`${label}: ${state}`}>
    <span className="flow-node-id">{id.replaceAll("_", " ")}</span>
    <strong>{label}</strong>
    <span className="flow-node-status">{state === "completed" ? "Done" : state === "running" ? "Running" : "Waiting"}</span>
  </div>;
}

function Connection({ active }) {
  return <div aria-hidden="true" className={`flow-link ${active ? "is-active" : ""}`} />;
}

function BranchConnection({ join = false, active }) {
  return <div className={`flow-branch-connection ${active ? "is-active" : ""}`} aria-hidden="true">
    <svg className="flow-desktop-wire" viewBox="0 0 32 168" fill="none"><path d={join ? "M0 37H16V84H32M0 131H16V84" : "M0 84H12M12 37V131M12 37H32M12 131H32"} /></svg>
    <svg className="flow-mobile-wire" viewBox="0 0 300 24" preserveAspectRatio="none" fill="none"><path d={join ? "M75 0V12H225V0M150 12V24" : "M150 0V12M75 24V12H225V24"} /></svg>
  </div>;
}

export default function QuestionGenerationGraph({ progress = {}, skill }) {
  return <main className="generation-shell flow-shell">
    <section className="generation-panel flow-panel" role="status" aria-live="polite">
      <header><div className="flow-beacon"><span /></div><span className="generation-kicker">LangGraph · live execution</span><h1>Generating questions for {skill}</h1></header>
      <div className="flow-canvas">
        <div className="flow-terminal"><span>START</span><small>{skill}</small></div>
        <BranchConnection active={Boolean(progress.build_graph || progress.discover_sources)} />
        <div className="flow-branches">
          <div className="flow-branch"><Step id="build_graph" label="Build concept graph" progress={progress} /><Connection active={Boolean(progress.graph_questions)} /><Step id="graph_questions" label="Generate questions" progress={progress} /></div>
          <div className="flow-branch"><Step id="discover_sources" label="Find interview sources" progress={progress} /><Connection active={Boolean(progress.extract_sources)} /><Step id="extract_sources" label="Extract source questions" progress={progress} /></div>
        </div>
        <BranchConnection join active={Boolean(progress.merge_and_save)} />
        <Step id="merge_and_save" label="Merge and save" progress={progress} />
        <Connection active={Boolean(progress.merge_and_save)} />
        <div className="flow-terminal flow-end"><span>END</span></div>
      </div>
      <div className="flow-legend"><span><i className="flow-running" />Running</span><span><i className="flow-completed" />Completed</span><span><i />Waiting</span></div>
    </section>
  </main>;
}
