"use client";
import type { Round, TeamState, TeamId } from "@/types/game";
import { otherTeamOf } from "@/types/game";
import { Ban, ClueTabs, VsFoot, type ClueHist } from "../vs";

// ④ 공개: 팀별 성적표 (왼쪽 우리 팀, 오른쪽 상대 팀) — 모든 폰이 같은 결과를 본다
export default function StageReveal({
  round,
  myTeamId,
  myTeam,
  otherTeam,
  acked,
  allAcked,
  ackedCount,
  presentCount,
  myHist,
  opHist,
  wait,
  onAck,
  onSkip,
}: {
  round: Round;
  myTeamId: TeamId;
  myTeam: TeamState;
  otherTeam: TeamState;
  acked: boolean;
  allAcked: boolean;
  ackedCount: number;
  presentCount: number;
  myHist: ClueHist;
  opHist: ClueHist;
  wait: React.ReactNode;
  onAck: () => void;
  onSkip: () => void;
}) {
  const opId = otherTeamOf(myTeamId);
  const hasIntercept = round.roundNumber >= 2;
  const my = round[myTeamId];
  const op = round[opId];

  return (
    <>
      <Ban small="RESULT">{round.roundNumber}라운드 결과</Ban>
      <div className="v-two">
        <div className="v-col cb">
          <div className="ch">{myTeam.name} (우리)</div>
          <Item q="우리 암호 풀기" ok={my.ownCorrect === true} yes="맞힘" no="틀림" badge="yc" />
          <Item
            q="상대 암호 훔치기"
            ok={op.intercepted === true}
            yes="훔침!"
            no="못 훔침"
            badge="st"
            none={!hasIntercept}
          />
        </div>
        <div className="v-col cr">
          <div className="ch">{otherTeam.name}</div>
          <Item q="자기 암호 풀기" ok={op.ownCorrect === true} yes="맞힘" no="틀림" badge="yc" />
          <Item
            q="우리 암호 훔치기"
            ok={my.intercepted === true}
            yes="훔침!"
            no="못 훔침"
            badge="st"
            none={!hasIntercept}
          />
        </div>
      </div>
      <div className="v-codes">
        <div>
          <span className="v-tag b">{myTeam.name} 암호</span>
          <b>{my.code.join(" ")}</b>
        </div>
        <div>
          <span className="v-tag r">{otherTeam.name} 암호</span>
          <b>{op.code.join(" ")}</b>
        </div>
      </div>

      <button type="button" className="v-gbtn slim" onClick={onAck} disabled={acked}>
        {acked ? `확인함 · 기다리는 중 (${ackedCount}/${presentCount})` : "확인"}
      </button>
      {acked && !allAcked && (
        <button type="button" className="v-link" onClick={onSkip}>
          기다리지 않고 넘어가기
        </button>
      )}

      <ClueTabs key="reveal" myHist={myHist} opHist={opHist} myKeywords={myTeam.keywords} />
      <VsFoot>{wait}</VsFoot>
    </>
  );
}

// 한 줄: 질문 / 결과 / (점수가 바뀐 경우만) 배지 — 배지 자리는 늘 비워 둬서 양쪽 줄이 맞음
function Item({
  q,
  ok,
  yes,
  no,
  badge,
  none,
}: {
  q: string;
  ok: boolean;
  yes: string;
  no: string;
  badge: "yc" | "st";
  none?: boolean;
}) {
  // 경고는 틀렸을 때, 훔침 ★는 맞혔을 때 생김
  const show = !none && (badge === "yc" ? !ok : ok);
  return (
    <div className="it">
      <span className="q">{q}</span>
      {none ? (
        <span className="v-mk x">1라운드 없음</span>
      ) : (
        <span className={`v-mk ${ok ? "y" : "n"}`}>{ok ? yes : no}</span>
      )}
      <span className="bln">
        {show && <span className={`v-badge ${badge}`}>{badge === "yc" ? "경고 +1" : "★ +1"}</span>}
      </span>
    </div>
  );
}
