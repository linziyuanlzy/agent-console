import ConfigEditor from "./ConfigEditor";

export default function ConfigPage() {
  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Config</h1>
      <div className="muted">OpenClaw 配置读取与编辑（含二次确认）</div>
      <ConfigEditor />
    </div>
  );
}
