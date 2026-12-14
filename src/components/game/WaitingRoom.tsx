"use client";
import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { useRouter } from "next/navigation";
import { assignTeamsAndStart, isPresent, serverNow } from "@/lib/game";
import type { Room, Player } from "@/types/game";
import { MIN_PLAYERS, MAX_PLAYERS } from "@/types/game";
import { Ban, VsFoot, VsScreen, WaitBox } from "./vs";

export default function WaitingRoom({
  room,
  players,
  me,
}: {
  room: Room;
  players: Player[];
  me: Player | undefined;
}) {
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const isHost = me?.isHost ?? false;
  const [now, setNow] = useState(() => serverNow());
  useEffect(() => {
    const t = setInterval(() => setNow(serverNow()), 5000);
    return () => clearInterval(t);
  }, []);
  // 연결이 끊긴 사람은 흐리게 (폰 화면이 꺼진 것일 수도 있어서 빼지는 않음)
  const here = players.filter((p) => isPresent(p, now) || p.uid === me?.uid);
  const count = players.length;
  const tooFew = count < MIN_PLAYERS;
  const tooMany = count > MAX_PLAYERS;
  const host = players.find((p) => p.isHost);
  // 방장이 없거나 자리를 비웠으면 누구든 팀을 나눌 수 있음
  const canLead = isHost || !host || !isPresent(host, now);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      toast.show("코드를 복사했어요", "success");
    } catch {
      toast.show("복사 실패", "error");
    }
  };

  const handleAssign = async () => {
    if (tooFew || tooMany) return;
    setBusy(true);
    try {
      await assignTeamsAndStart(room.id);
    } catch (e: any) {
      toast.show(e?.message || "팀 배정 실패", "error");
    }
    setBusy(false);
  };

  return (
    <VsScreen>
      {!room.hubSid && (
        <div style={{ paddingTop: 10 }}>
          <button type="button" className="v-link" onClick={() => router.push("/")}>
            ← 메인으로
          </button>
        </div>
      )}
      <Ban small="LOBBY" style={{ marginTop: room.hubSid ? 22 : 0 }}>
        요원 집결 중
      </Ban>
      <div className="v-big2">
        {count} / {MAX_PLAYERS}
      </div>

      {!room.hubSid && (
        <div className="v-code">
          <span className="v-dh" style={{ fontSize: 15, color: "#c9d2ff" }}>
            방 코드
          </span>
          <b>{room.code}</b>
          <button type="button" className="v-sbtn" style={{ width: "auto", padding: "5px 10px" }} onClick={copyCode}>
            복사
          </button>
        </div>
      )}

      <div className="v-list">
        {players.map((p) => (
          <div key={p.uid} className={[p.isHost ? "host" : "", here.includes(p) ? "" : "away"].join(" ")}>
            {p.isHost ? "👑 " : ""}
            {p.nickname}
            {p.uid === me?.uid ? " (나)" : !here.includes(p) ? " · 끊김" : ""}
          </div>
        ))}
      </div>

      <div className="v-note">4~8명 · 같은 방에서 각자 폰으로 · 팀은 무작위로 나뉘어요</div>
      {tooFew && (
        <div className="v-note warn" style={{ fontSize: 14 }}>
          {MIN_PLAYERS}명부터 시작할 수 있어요 (3명은 팀을 고르게 나눌 수 없어요)
        </div>
      )}
      {tooMany && (
        <div className="v-note warn" style={{ fontSize: 14 }}>
          최대 {MAX_PLAYERS}명까지예요. {count - MAX_PLAYERS}명이 나가야 시작할 수 있어요
        </div>
      )}

      <VsFoot>
        {canLead ? (
          <button type="button" className="v-gbtn" onClick={handleAssign} disabled={tooFew || tooMany || busy}>
            {tooFew ? `${MIN_PLAYERS - count}명 더 필요해요` : "팀 나누기!"}
          </button>
        ) : (
          <WaitBox>
            기다리는 중: 방장 <b>{host?.nickname || ""}</b>이 팀을 나누면 시작해요
          </WaitBox>
        )}
      </VsFoot>
    </VsScreen>
  );
}
