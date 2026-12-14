"use client";
import { goToKeywordReveal } from "@/lib/game";
import type { Room, Player } from "@/types/game";
import { useToast } from "@/components/ui/toast";
import { Ban, VsFoot, VsScreen } from "./vs";
import { ClueBanList } from "./RulesContent";

export default function RulesIntro({
  room,
  players,
  me,
}: {
  room: Room;
  players: Player[];
  me: Player | undefined;
}) {
  const toast = useToast();
  // 누구든 넘길 수 있음 (방장 폰이 꺼져도 멈추지 않게)
  const handleNext = async () => {
    try {
      await goToKeywordReveal(room.id);
    } catch (e: any) {
      toast.show(e?.message || "넘기기 실패", "error");
    }
  };

  return (
    <VsScreen>
      <Ban small="BRIEFING" style={{ marginTop: 22 }}>
        시작 전에
      </Ban>
      <div className="v-card" style={{ fontSize: 14, lineHeight: 1.6 }}>
        <div className="v-dh" style={{ fontSize: 18, marginBottom: 2 }}>
          한 라운드 순서
        </div>
        <b>① 출제</b> 출제자 둘이 동시에 단서 3개 (먼저 낸 쪽이 생기면 30초)
        <br />
        <b>② 우리팀 풀기</b> 우리 단서로 우리 암호 맞히기
        <br />
        <b>③ 상대팀 훔치기</b> 상대 단서로 상대 암호 맞히기
        <br />
        <b>④ 공개</b> 두 팀 결과를 같이 확인
        <div style={{ color: "#6a7090", fontSize: 12.5, marginTop: 4 }}>
          1라운드는 훔치기 없음 · 승패는 라운드가 끝날 때만 판정
        </div>
      </div>
      <div className="v-guide">
        <div>
          상대 암호를 <b>2번 맞히면</b> 승리
        </div>
        <div>
          우리 암호를 <b>2번 틀리면</b> 패배
        </div>
      </div>
      <div className="v-note warn">출제자는 단서를 낸 뒤 말하지 않아요. 표정도 조심!</div>
      <div className="v-note" style={{ fontSize: 14 }}>
        이런 단서는 안 돼요 · 예: 우리 키워드가 「사과」일 때
      </div>
      <ClueBanList />
      <VsFoot>
        <button type="button" className="v-gbtn" onClick={handleNext}>
          확인했어요 · 단어 보기
        </button>
      </VsFoot>
    </VsScreen>
  );
}
