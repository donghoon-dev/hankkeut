// 앱 아이콘: 크림색 바탕에 잔디 세 칸과 테라코타 '한 끗' 한 칸.
// 가운데 60% 안에만 그려서 마스커블(maskable) 아이콘으로도 잘리지 않는다.
export function IconArt({ size }: { size: number }) {
  const cell = size * 0.26;
  const gap = size * 0.06;
  const r = size * 0.06;
  const colors = ["#9cc98f", "#67a862", "#3e7f45", "#c8643b"];
  return (
    <div
      style={{
        width: size,
        height: size,
        background: "#faf7f2",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", width: cell * 2 + gap, gap }}>
        {colors.map((c) => (
          <div key={c} style={{ width: cell, height: cell, borderRadius: r, background: c }} />
        ))}
      </div>
    </div>
  );
}
