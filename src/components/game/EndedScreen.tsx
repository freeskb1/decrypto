"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast";
import { subscribeTeam, rematchNewTeams } from "@/lib/game";
import { hubReturnUrl, goToHub } from "@/lib/hub";
import type { Room, Player, TeamState, TeamId } from "@/types/game";
import { otherTeamOf } from "@/types/game";
import { Ban, VsFoot, VsHeader, VsLoading, VsScreen } from "./vs";
import NoteSheet from "./NoteSheet";

export default function EndedScreen({
  room,
  players,
  me,
}: {
  room: Room;
  players: Player[];
  me: Player | undefined;
}) {
  const router = useRouter();
  const toast = useToast();
  const [white, setWhite] = useState<TeamState | null>(null);
  const [black, setBlack] = useState<TeamState | null>(null);
  const [showNotes, setShowNotes] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hasHub, setHasHub] = useState(false);

  useEffect(() => {
    const u1 = subscribeTeam(room.id, "white", setWhite);
    const u2 = subscribeTeam(room.id, "black", setBlack);
    return () => {
      u1();
      u2();
    };
  }, [room.id]);

  useEffect(() => {
    setHasHub(!!room.hubSid || hubReturnUrl(false) !== null);
  }, [room.hubSid]);

  if (!white || !black || !me?.team) {
    return <VsLoading />;
  }

  const myTeamId: TeamId = me.team;
  const isDraw = room.winner === "draw";
  const winnerTeam = room.winner === "white" ? white : room.winner === "black" ? black : null;
  const myWon = room.winner === myTeamId;
  const title = isDraw ? "DRAW" : myWon ? "WIN!" : winnerTeam ? "LOSE" : "END";
  const sub = isDraw ? "공동 승리" : winnerTeam ? `${winnerTeam.name} 승리` : "게임 끝";
  const oppId = otherTeamOf(myTeamId);
  const oppTeam = oppId === "white" ? white : black;
  const tb = room.tiebreak;

  const handleRematch = async () => {
    setBusy(true);
    try {
      await rematchNewTeams(room.id);
    } catch (e: any) {
      toast.show(e?.message || "다시 하기 실패", "error");
    }
    setBusy(false);
  };

  const handleHub = () => {
    if (hubReturnUrl(me.isHost)) {
      goToHub(me.isHost);
    } else {
      toast.show("말랑월드 주소를 찾지 못했어요", "error");
    }
  };

  return (
    <VsScreen>
      <VsHeader
        myTeamId={myTeamId}
        white={white}
        black={black}
        players={players}
        label="FINAL"
        onOpenNotes={() => setShowNotes(true)}
      />
      <div
        className="v-big2"
        style={{ marginTop: 18, fontSize: 46, ...(title === "LOSE" ? { color: "#ff8f8f", textShadow: "0 0 16px #ff3d55, 0 3px 0 #7a1020" } : {}) }}
      >
        {title}
      </div>
      <Ban>{sub}</Ban>
      <div className="v-card" style={{ textAlign: "center" }}>
        <div className="v-dh" style={{ fontSize: 18 }}>{room.endReason || "게임이 끝났어요"}</div>
      </div>

      {tb && (tb.white || tb.black) && (
        <div className="v-card" style={{ fontSize: 13 }}>
          <div className="v-dh" style={{ fontSize: 16, marginBottom: 2 }}>상대 키워드 맞히기</div>
          {(["white", "black"] as TeamId[]).map((t) => {
            const g = t === "white" ? tb.white : tb.black;
            const team = t === "white" ? white : black;
            return (
              <div key={t}>
                <b>{team.name}</b>
                <span style={{ color: "#6a7090" }}> · {g ? g.join(", ") : "—"}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="v-sw">
        <div className="v-swl">
          <span className="v-tag r">{oppTeam.name}</span> 비밀 단어
        </div>
        <div className="v-swg">
          {oppTeam.keywords.map((w, i) => (
            <div key={i}>
              <span className="v-dn">{i + 1}</span>
              {w}
            </div>
          ))}
        </div>
      </div>

      <VsFoot>
        <button type="button" className="v-gbtn" onClick={handleRematch} disabled={busy}>
          한 판 더! · 팀 새로 섞기
        </button>
        {hasHub ? (
          <button type="button" className="v-sbtn" onClick={handleHub}>
            말랑월드로
          </button>
        ) : (
          <button type="button" className="v-sbtn" onClick={() => router.push("/")}>
            처음 화면으로
          </button>
        )}
      </VsFoot>

      {showNotes && (
        <NoteSheet
          room={room}
          white={white}
          black={black}
          myTeamId={myTeamId}
          reveal
          onClose={() => setShowNotes(false)}
        />
      )}
    </VsScreen>
  );
}
