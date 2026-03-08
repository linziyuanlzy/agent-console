import FilesPanel from "./FilesPanel";

export default function FilesPage() {
  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Files</h1>
      <div className="muted">工作区文件树与文件编辑（含二次确认保存）</div>
      <FilesPanel />
    </div>
  );
}
