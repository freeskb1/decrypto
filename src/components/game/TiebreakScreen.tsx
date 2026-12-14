"use client";
import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { subscribeTeam, submitTiebreak } from "@/lib/game";
import type { Room, Player, TeamState, TeamId } from "@/types/game";
import { nameList } from "./ui";
import { Ban, ClueBox, VsFoot, VsHeader, VsLoading, VsScreen, WaitBox, historyFromAccumulation } from "./vs";

// 동점일 때: 각 팀이 상대 키워드 4개를 팀으로 맞힌다
export default function TiebreakScreen({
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
  const [guesses, setGuesses] = useState<string[]>(["", "", "", ""]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const u1 = subscribeTeam(room.id, "white", setWhite);
    const u2 = subscribeTeam(room.id, "black", setBlack);
    return () => {
      u1();
      u2();
    };
  }, [room.id]);

  if (!white || !black || !me?.team) {
    return <VsLoading />;
  }

  const myTeamId: TeamId = me.team;
  const myTeam = myTeamId === "white" ? white : black;
  const opp = myTeamId === "white" ? black : white;
  const tb = room.tiebreak;
  const mySubmitted = tb ? (myTeamId === "white" ? tb.white : tb.black) : null;
  const myBy = tb ? (myTeamId === "white" ? tb.whiteBy : tb.blackBy) : "";
  const pending = (["white", "black"] as TeamId[]).filter((t) => !(tb && tb[t]));

  const handleSubmit = async () => {
    if (guesses.every((g) => !g.trim())) {
      toast.show("하나라도 적어주세요", "error");
      return;
    }
    setBusy(true);
    try {
      const res = await submitTiebreak(room.id, myTeamId, guesses, me.uid, me.nickname);
      if (res === "already") toast.show("이미 팀 답이 제출됐어요", "info");
    } catch (e: any) {
      toast.show(e?.message || "제출 실패", "error");
    }
    setBusy(false);
  };

  void myTeam;
  return (
    <VsScreen>
      <VsHeader myTeamId={myTeamId} white={white} black={black} players={players} label="TIEBREAK" />
      <Ban small="TIEBREAK" sm op>
        {opp.name} 단어 맞히기
      </Ban>
      <div className="v-note" style={{ fontSize: 14 }}>
        {tb?.prefix || "동점"} · 상대 비밀 단어 4개를 번호대로 적어요. 더 많이 맞힌 팀이 이겨요
      </div>

      <ClueBox hist={historyFromAccumulation(opp.clueAccumulation)} op />

      {mySubmitted ? (
        <div className="v-sw">
          <div className="v-swl">
            우리 팀 답 제출 완료 · {myBy}
          </div>
          <div className="v-swg">
            {mySubmitted.map((g, i) => (
              <div key={i}>
                <span className="v-dn">{i + 1}</span>
                {g || "—"}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="v-tb">
            {[0, 1, 2, 3].map((i) => (
              <label key={i}>
                <span className="v-dn">{i + 1}</span>
                <input
                  value={guesses[i]}
                  onChange={(e) => {
                    const next = [...guesses];
                    next[i] = e.target.value;
                    setGuesses(next);
                  }}
                  maxLength={20}
                  placeholder="단어"
                />
              </label>
            ))}
          </div>
          <div className="v-note" style={{ fontSize: 13, color: "#a9b4e0" }}>
            팀에서 한 사람만 적어서 제출해요 · 제출하면 바꿀 수 없어요
          </div>
          <button type="button" className="v-gbtn red" onClick={handleSubmit} disabled={busy}>
            {busy ? "제출하는 중…" : "우리 팀 답 제출"}
          </button>
        </>
      )}

      <VsFoot>
        <WaitBox ok={pending.length === 0}>
          기다리는 중: <b>{nameList(pending.map((t) => (t === "white" ? white : black).name))}</b> 답 (
          {nameList(players.filter((p) => p.team && pending.includes(p.team)).map((p) => p.nickname))})
        </WaitBox>
      </VsFoot>
    </VsScreen>
  );
}

