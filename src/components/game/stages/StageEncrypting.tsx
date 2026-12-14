"use client";
import { useState } from "react";
import { useToast } from "@/components/ui/toast";
import { submitClues, takeOverEncryptor } from "@/lib/game";
import type { Room, Round, TeamState, TeamId, Player } from "@/types/game";
import { validateClues } from "@/types/game";
import { Ban, ClueTabs, HoldCards, VsFoot, type ClueHist } from "../vs";
import { CLUE_BANS } from "../RulesContent";

// ① 출제: 출제자는 암호 카드를 보고 단서 3개, 팀원은 기다리면서 단서 기록을 본다
export default function StageEncrypting({
  room,
  round,
  myTeam,
  myTeamId,
  me,
  encryptorName,
  canTakeOver,
  takeOverReason,
  myHist,
  opHist,
  wait,
}: {
  room: Room;
  round: Round;
  myTeam: TeamState;
  myTeamId: TeamId;
  me: Player;
  encryptorName: string;
  canTakeOver?: boolean; // 출제자가 연결이 끊겼거나 시간이 다 됨 → 팀원이 대신 쓸 수 있음
  takeOverReason?: string;
  myHist: ClueHist;
  opHist: ClueHist;
  wait: React.ReactNode;
}) {
  const toast = useToast();
  const [taking, setTaking] = useState(false);
  const myRound = round[myTeamId];
  const isMeEncryptor = myRound.encryptorUid === me.uid;
  const mySubmitted = myRound.cluesSubmittedAt !== null;
  const tabs = (
    <ClueTabs key={isMeEncryptor ? "enc" : "mate"} myHist={myHist} opHist={opHist} myKeywords={myTeam.keywords} defaultTab={isMeEncryptor ? "me" : "op"} />
  );

  if (isMeEncryptor) {
    return (
      <EncryptorView
        room={room}
        round={round}
        myTeam={myTeam}
        myTeamId={myTeamId}
        me={me}
        submitted={mySubmitted}
        tabs={tabs}
        wait={wait}
      />
    );
  }

  return (
    <>
      <div className="v-ringwrap">
        {!mySubmitted && <div className="v-ring" />}
        <Ban style={{ fontSize: 23 }}>
          {mySubmitted ? "우리 단서 준비 완료" : `${encryptorName}님이 출제 중`}
        </Ban>
        <div className="v-note" style={{ marginTop: 4 }}>
          {mySubmitted ? "상대 팀을 기다려요" : "기다리는 동안 상대팀 단서를 보며 추리해 봐요"}
        </div>
      </div>
      {!mySubmitted && canTakeOver && (
        <div className="v-card" style={{ textAlign: "center" }}>
          <div className="v-dh" style={{ color: "#c21d3a", fontSize: 16, marginBottom: 6 }}>
            {takeOverReason}
          </div>
          <button
            type="button"
            className="v-gbtn slim red"
            disabled={taking}
            onClick={async () => {
              setTaking(true);
              try {
                await takeOverEncryptor(room.id, round.roundNumber, myTeamId, me.uid);
              } catch (e: any) {
                toast.show(e?.message || "대신하기 실패", "error");
              }
              setTaking(false);
            }}
          >
            내가 대신 출제하기
          </button>
        </div>
      )}
      {tabs}
      <VsFoot>{wait}</VsFoot>
    </>
  );
}

function EncryptorView({
  room,
  round,
  myTeam,
  myTeamId,
  me,
  submitted,
  tabs,
  wait,
}: {
  room: Room;
  round: Round;
  myTeam: TeamState;
  myTeamId: TeamId;
  me: Player;
  submitted: boolean;
  tabs: React.ReactNode;
  wait: React.ReactNode;
}) {
  const toast = useToast();
  const myRound = round[myTeamId];
  const [clues, setClues] = useState<string[]>(["", "", ""]);
  const [submitting, setSubmitting] = useState(false);
  const [holding, setHolding] = useState(false);

  // 지난 라운드 단서는 모두 공개돼 기록에 쌓여 있음
  const previous = Object.values(myTeam.clueAccumulation).reduce<string[]>((acc, arr) => acc.concat(arr), []);

  const handleSubmit = async () => {
    const bad = validateClues(clues, myTeam.keywords, previous);
    if (bad) {
      toast.show(bad, "error");
      return;
    }
    setSubmitting(true);
    try {
      await submitClues(room.id, round.roundNumber, myTeamId, me.uid, clues);
      toast.show("송신 완료!", "success");
    } catch (e: any) {
      toast.show(e?.message || "제출 실패", "error");
    }
    setSubmitting(false);
  };

  if (submitted) {
    return (
      <>
        <Ban small="SENT">송신 완료</Ban>
        <HoldCards code={myRound.code} onHoldChange={setHolding} />
        <div className="v-card">
          {myRound.clues.map((c, i) => (
            <div key={i} className="v-inp">
              <b>{holding ? myRound.code[i] : "?"}</b>
              <span className="done">{c}</span>
            </div>
          ))}
        </div>
        <div className="v-note">이제 말하지 말고 기다려요. 표정도 조심!</div>
        {tabs}
        <VsFoot>{wait}</VsFoot>
      </>
    );
  }

  return (
    <>
      <Ban small="YOUR TURN">암호 카드 3장</Ban>
      <HoldCards code={myRound.code} onHoldChange={setHolding} />
      <div className="v-card">
        {[0, 1, 2].map((i) => (
          <label key={i} className="v-inp">
            <b>{holding ? myRound.code[i] : "?"}</b>
            <em>{holding ? myTeam.keywords[myRound.code[i] - 1] || "" : "••"}</em>
            <input
              value={clues[i]}
              onChange={(e) => {
                const next = [...clues];
                next[i] = e.target.value;
                setClues(next);
              }}
              placeholder="단서 입력"
              maxLength={20}
            />
          </label>
        ))}
      </div>
      <BanLine />
      <button type="button" className="v-gbtn" onClick={handleSubmit} disabled={submitting}>
        {submitting ? "송신 중…" : "송신!"}
      </button>
      {tabs}
      <VsFoot>{wait}</VsFoot>
    </>
  );
}

// 금지 단서: 한 줄 + [자세히] 누르면 예시 펼침
function BanLine() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className="v-note" style={{ fontSize: 13, color: "#a9b4e0" }}>
        ✕ 키워드 자체 · 글자 수 · 발음 · 번역 · 이미 쓴 단서{" "}
        <button type="button" className="v-link" style={{ fontSize: 13, padding: 0 }} onClick={() => setOpen((v) => !v)}>
          {open ? "접기" : "자세히"}
        </button>
      </div>
      {open && (
        <div className="v-card" style={{ marginTop: 6, fontSize: 12.5, lineHeight: 1.45 }}>
          <div style={{ color: "#6a7090", marginBottom: 2 }}>예: 우리 키워드가 「사과」일 때</div>
          {CLUE_BANS.map((f, i) => (
            <div key={i} style={{ padding: "4px 0", borderTop: i ? "1px dashed #d6d9e6" : undefined }}>
              <b style={{ color: "#c21d3a" }}>✕</b> <b>{f.title}</b>
              {f.auto && <span style={{ color: "#3d6bff", fontSize: 11 }}> · 자동 차단</span>}
              <div style={{ color: "#6a7090", paddingLeft: 14 }}>{f.example}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
