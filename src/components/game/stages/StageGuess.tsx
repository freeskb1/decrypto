"use client";
import { useState } from "react";
import { useToast } from "@/components/ui/toast";
import { draftKey, setDraft, submitTeamGuess } from "@/lib/game";
import type { Room, Round, TeamState, TeamId, Player } from "@/types/game";
import { Ban, ClueTabs, GuessCard, HoldCards, VsFoot, type ClueHist } from "../vs";

// ② 우리팀 풀기(decode): 우리 단서로 우리 암호 맞히기
// ③ 상대팀 훔치기(intercept): 상대 단서로 상대 암호 맞히기
// 두 팀이 동시에 하고, 결과는 두 팀 다 끝난 뒤 다 같이 공개 때 나온다
export default function StageGuess({
  room,
  round,
  target,
  kind,
  myTeamId,
  me,
  myTeam,
  targetTeam,
  myHist,
  opHist,
  wait,
}: {
  room: Room;
  round: Round;
  target: TeamId;
  kind: "intercept" | "decode";
  myTeamId: TeamId;
  me: Player;
  myTeam: TeamState;
  targetTeam: TeamState;
  actingTeam: TeamState;
  myHist: ClueHist;
  opHist: ClueHist;
  wait: React.ReactNode;
}) {
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const data = round[target];
  const actingTeamId: TeamId = kind === "intercept" ? (target === "white" ? "black" : "white") : target;
  const isTargetEncryptor = data.encryptorUid === me.uid;
  const canAct = myTeamId === actingTeamId && !(kind === "decode" && isTargetEncryptor);
  const op = kind === "intercept";

  const key = draftKey(target, kind);
  const draft = round.drafts[key];
  const submitted = kind === "decode" ? data.ownGuess : data.interceptGuess;
  const picks = submitted || (draft ? draft.picks : [0, 0, 0]);
  const complete = picks.every((p) => p >= 1 && p <= 4);

  const handlePick = (i: number, n: number) => {
    const next = [...picks];
    if (next[i] === n) {
      next[i] = 0; // 같은 숫자 다시 누르면 비우기
    } else {
      for (let j = 0; j < 3; j++) if (j !== i && next[j] === n) next[j] = 0;
      next[i] = n;
    }
    setDraft(room.id, round.roundNumber, key, next, me.uid, me.nickname).catch(() => {
      toast.show("저장 실패. 다시 눌러주세요", "error");
    });
  };

  const handleSubmit = async () => {
    if (!complete) return;
    setSubmitting(true);
    try {
      const res = await submitTeamGuess(room.id, round.roundNumber, target, kind, picks, me.uid);
      if (res === "already") toast.show("이미 팀 답이 제출됐어요", "info");
    } catch (e: any) {
      toast.show(e?.message || "제출 실패", "error");
    }
    setSubmitting(false);
  };

  // 다른 팀원이 고르고 있을 때만 짧게 알려줌
  const otherEditor = !submitted && draft && draft.editorUid !== me.uid ? draft.editorName : null;
  const picking = canAct && !submitted;

  return (
    <>
      {op ? (
        <Ban small="INTERCEPT" sm op>
          {targetTeam.name} 암호 훔치기
        </Ban>
      ) : (
        <Ban small="DECODE" sm>
          우리 단서 풀기
        </Ban>
      )}

      {isTargetEncryptor && kind === "decode" && <HoldCards code={data.code} keywords={myTeam.keywords} />}

      <GuessCard clues={data.clues} picks={picks} op={op} onPick={handlePick} disabled={!picking || submitting} />

      {otherEditor && (
        <div className="v-editor">
          <b style={{ color: "#fff" }}>{otherEditor}</b>이(가) 같이 고르는 중
        </div>
      )}

      {picking ? (
        <button
          type="button"
          className={op ? "v-gbtn slim red" : "v-gbtn slim"}
          onClick={handleSubmit}
          disabled={!complete || submitting}
        >
          {submitting
            ? "제출하는 중…"
            : complete
            ? `${op ? "훔치기" : "풀기"} 제출 · ${picks.join("-")}`
            : "번호 3개 선택"}
        </button>
      ) : submitted ? (
        <div className="v-note">
          우리 팀 답 제출함 · <b className="v-orb" style={{ color: "#ffd44d" }}>{submitted.join("-")}</b>
        </div>
      ) : isTargetEncryptor ? (
        <div className="v-note warn">출제자는 말하지 말고 지켜봐요. 표정도 조심!</div>
      ) : null}

      <ClueTabs key={kind} myHist={myHist} opHist={opHist} myKeywords={myTeam.keywords} defaultTab={op ? "op" : "me"} />
      <VsFoot>{wait}</VsFoot>
    </>
  );
}
