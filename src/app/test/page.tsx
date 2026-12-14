"use client";
// 한 PC로 여러 명 테스트: 칸마다 다른 익명 플레이어(?seat=N)로 같은 방에 들어간다.
// 말랑월드 입장 흐름(방장이 h{번호} 방을 만들고 나머지는 자동 입장)을 그대로 쓰되 hub 주소는 안 넘김
// → 말랑월드 버튼/따라가기는 꺼진 상태.
import { useEffect, useState } from "react";

const NAMES = ["방장", "철수", "영희", "민수", "지영", "현우", "수진", "동훈"];

interface Session {
  room: string;
  sid: string;
  count: number;
}

function newSession(count: number): Session {
  // 실제 말랑월드 방 번호와 안 겹치게 9로 시작하는 9자리
  const room = "9" + String(Date.now() % 1e8).padStart(8, "0");
  const sid = "test" + Math.random().toString(36).slice(2, 8);
  return { room, sid, count };
}

function seatUrl(s: Session, seat: number): string {
  const q = new URLSearchParams({
    room: s.room,
    sid: s.sid,
    uid: `test-${seat}`,
    name: NAMES[seat - 1],
    host: seat === 1 ? "1" : "0",
    seat: String(seat),
  });
  return `/room/h${s.room}?${q.toString()}`;
}

export default function TestPage() {
  const [count, setCount] = useState(6);
  const [session, setSession] = useState<Session | null>(null);
  const [zoom, setZoom] = useState(0.8);
  const [focus, setFocus] = useState<number | null>(null);
  const [reloadKeys, setReloadKeys] = useState<Record<number, number>>({});

  // 새로고침해도 같은 테스트 방 유지
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("decrypto-test");
      if (saved) setSession(JSON.parse(saved));
    } catch {
      // 무시
    }
  }, []);

  const start = (n: number) => {
    const s = newSession(n);
    sessionStorage.setItem("decrypto-test", JSON.stringify(s));
    setSession(s);
    setFocus(null);
    setReloadKeys({});
  };

  const W = 390;
  const H = 780;
  const seats = session ? Array.from({ length: session.count }, (_, i) => i + 1) : [];

  return (
    <div style={{ minHeight: "100vh", background: "#2b2a28", color: "#eee", fontFamily: "sans-serif" }}>
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          alignItems: "center",
          padding: "10px 14px",
          background: "#1d1c1a",
          borderBottom: "1px solid #444",
          fontSize: 14,
        }}
      >
        <b style={{ letterSpacing: 2 }}>DECRYPTO 한 PC 테스트</b>
        <label>
          인원{" "}
          <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {[4, 5, 6, 7, 8].map((n) => (
              <option key={n} value={n}>
                {n}명 {n === 6 ? "(3:3)" : ""}
              </option>
            ))}
          </select>
        </label>
        <button onClick={() => start(count)} style={btn}>
          {session ? "새 테스트 방" : "테스트 시작"}
        </button>
        <label>
          크기{" "}
          <select value={zoom} onChange={(e) => setZoom(Number(e.target.value))}>
            {[0.5, 0.6, 0.7, 0.8, 0.9, 1].map((z) => (
              <option key={z} value={z}>
                {Math.round(z * 100)}%
              </option>
            ))}
          </select>
        </label>
        {focus !== null && (
          <button onClick={() => setFocus(null)} style={btn}>
            전체 보기
          </button>
        )}
        {session && <span style={{ color: "#999" }}>방 h{session.room} · 1번 칸이 방장</span>}
      </div>

      {!session && (
        <div style={{ padding: 30, lineHeight: 1.7, maxWidth: 560 }}>
          인원을 고르고 <b>테스트 시작</b>을 누르면 칸마다 다른 플레이어로 같은 방에 들어가요.
          <br />
          1번 칸(방장)에서 게임을 시작하면 팀이 나뉘어요. 각 칸에서 그 사람 차례를 직접 눌러 진행하면 돼요.
          <br />
          <span style={{ color: "#999" }}>테스트 방은 실제 서버에 만들어져요 (9로 시작하는 방 번호).</span>
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, padding: 12, justifyContent: "center" }}>
        {session &&
          seats.map((seat) => {
            const hidden = focus !== null && focus !== seat;
            const z = focus === seat ? 1 : zoom;
            return (
              <div key={seat} style={{ display: hidden ? "none" : "block" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                  <span>
                    {seat}. {NAMES[seat - 1]}
                  </span>
                  <span style={{ display: "flex", gap: 6 }}>
                    <button
                      style={mini}
                      onClick={() => setReloadKeys((k) => ({ ...k, [seat]: (k[seat] || 0) + 1 }))}
                    >
                      새로고침
                    </button>
                    <button style={mini} onClick={() => setFocus(focus === seat ? null : seat)}>
                      {focus === seat ? "작게" : "크게"}
                    </button>
                  </span>
                </div>
                <div style={{ width: W * z, height: H * z, overflow: "hidden", borderRadius: 12, background: "#fff" }}>
                  <iframe
                    key={`${session.sid}-${seat}-${reloadKeys[seat] || 0}`}
                    src={seatUrl(session, seat)}
                    title={`seat ${seat}`}
                    style={{
                      width: W,
                      height: H,
                      border: 0,
                      transform: `scale(${z})`,
                      transformOrigin: "0 0",
                    }}
                  />
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}

const btn: React.CSSProperties = {
  padding: "5px 12px",
  borderRadius: 8,
  border: "1px solid #666",
  background: "#3a3936",
  color: "#fff",
  cursor: "pointer",
};
const mini: React.CSSProperties = { ...btn, padding: "1px 8px", fontSize: 11 };
