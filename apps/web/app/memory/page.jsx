import MemoryPanel from "./MemoryPanel";

export default function MemoryPage() {
  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Memory & QMD</h1>
      <div className="muted">长期记忆检索与 QMD 状态展示</div>
      <MemoryPanel />
    </div>
  );
}
