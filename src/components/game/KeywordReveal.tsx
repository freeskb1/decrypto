"use client";
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import {
  subscribeTeam,
  shuffleTeamKeywords,
  markTeamReady,
  startFirstRoundIfReady,
} from "@/lib/game";
import type { Room, Player, TeamState, TeamId } from "@/types/game";
import { nameList } from "./ui";
import { Ban, VsFoot, VsHeader, VsLoading, VsScreen, WaitBox } from "./vs";

export default function KeywordReveal({
  room,
  players,
  me,
}: {
  room: Room;
  players: Player[];
  me: Player | undefined;
}) {
  const toast = useToast();
  const [white, setWhite] = useState<TeamState | null>(null);
  const [black, setBlack] = useState<TeamState | null>(null);
  const [busy, setBusy] = useState(false);
  const startTried = useRef(false);

  useEffect(() => {
    const u1 = subscribeTeam(room.id, "white", setWhite);
    const u2 = subscribeTeam(room.id, "black", setBlack);
    return () => {
      u1();
      u2();
    };
  }, [room.id]);

  // 안전망: 양 팀 모두 준비됐는데 아직 시작 안 됐으면 누구 폰이든 1라운드 시작 (멱등)
  const bothReady = white?.keywordReady === true && black?.keywordReady === true;
  useEffect(() => {
    if (!bothReady || room.phase !== "keyword_reveal") {
      startTried.current = false;
      return;
    }
    if (startTried.current) return;
    startTried.current = true;
    startFirstRoundIfReady(room.id).catch((e) => {
      startTried.current = false;
      console.error("startFirstRound error:", e);
    });
  }, [bothReady, room.id, room.phase]);

  if (!white || !black || !me?.team) {
    return <VsLoading />;
  }

  const myTeamId: TeamId = me.team;
  const myTeam = myTeamId === "white" ? white : black;
  const remaining = Math.max(0, 2 - myTeam.shuffleUsedCount);
  const myReady = myTeam.keywordReady;
  const notReady = (["white", "black"] as TeamId[]).filter(
    (t) => !(t === "white" ? white : black).keywordReady
  );

  const handleShuffle = async () => {
    if (remaining <= 0) return;
    setBusy(true);
    try {
      await shuffleTeamKeywords(room.id, myTeamId);
      toast.show("새 키워드를 받았어요", "success");
    } catch (e: any) {
      toast.show(e?.message || "다시 뽑기 실패", "error");
    }
    setBusy(false);
  };

  const handleReady = async () => {
    if (myReady) return;
    setBusy(true);
    try {
      await markTeamReady(room.id, myTeamId);
    } catch (e: any) {
      toast.show(e?.message || "준비 완료 처리 실패", "error");
    }
    setBusy(false);
  };

  return (
    <VsScreen>
      <VsHeader myTeamId={myTeamId} white={white} black={black} players={players} label="READY" />
      <Ban small="SECRET">우리 팀 비밀 단어</Ban>
      <div className="v-kw">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <span className="v-dn">{i + 1}</span>
            {myTeam.keywords[i] || "?"}
          </div>
        ))}
      </div>
      <button
        type="button"
        className="v-sbtn"
        onClick={handleShuffle}
        disabled={remaining <= 0 || myReady || busy}
      >
        단어 다시 뽑기 <b>{remaining}회 남음</b>
      </button>
      <div className="v-note" style={{ fontSize: 13, color: "#a9b4e0" }}>
        어색한 단어가 있으면 팀이 의논해서 바꿔요 · 게임 내내 그대로예요
      </div>
      <div className="v-note warn">상대 팀에게 화면이 보이지 않게!</div>

      <VsFoot>
        <WaitBox ok={!notReady.length}>
          {notReady.length ? (
            <>
              기다리는 중: <b>{nameList(notReady.map((t) => (t === "white" ? white : black).name))}</b> 준비
            </>
          ) : (
            "1라운드 시작하는 중…"
          )}
        </WaitBox>
        <button type="button" className="v-gbtn" onClick={handleReady} disabled={myReady || busy}>
          {busy ? "보내는 중…" : myReady ? "준비 완료됨" : "준비 완료!"}
        </button>
      </VsFoot>
    </VsScreen>
  );
}
