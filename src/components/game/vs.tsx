"use client";
// VS 대결 테마 공용 부품 (파랑 = 우리 팀, 빨강 = 상대 팀)
import { useState } from "react";
import type { Player, Round, TeamId, TeamState } from "@/types/game";
import { codeRevealed, otherTeamOf } from "@/types/game";
import { cn } from "@/lib/utils";

export function VsScreen({ children }: { children: React.ReactNode }) {
  return (
    <div className="v-root">
      <div className="v-ph">
        <div className="v-body">{children}</div>
      </div>
    </div>
  );
}

export function VsLoading() {
  return (
    <VsScreen>
      <div className="v-ringwrap" style={{ marginTop: 80 }}>
        <div className="v-ring" />
        <div className="v-note">불러오는 중…</div>
      </div>
    </VsScreen>
  );
}

// 위쪽 고정 영역 (VS + 단계) 아래에 오는 하단 고정 버튼 영역
export function VsFoot({ children }: { children: React.ReactNode }) {
  return <div className="v-foot">{children}</div>;
}

// ----- 점수: 훔침 ★★ 경고 ▮▮ -----
export function Score({ team }: { team: TeamState }) {
  return (
    <span className="v-sc">
      <span className="lbl">훔침</span>
      {[0, 1].map((i) => (
        <i key={i} className={cn("st", i < team.interceptionTokens && "on")}>
          ★
        </i>
      ))}
      <span className="lbl gap">경고</span>
      {[0, 1].map((i) => (
        <i key={i} className={cn("yc", i < team.miscommunicationTokens && "on")} />
      ))}
    </span>
  );
}

export const STAGE_NAMES = ["출제", "우리팀 풀기", "상대팀 훔치기", "공개"];

function Faces({ players, red }: { players: Player[]; red?: boolean }) {
  const shown = players.slice(0, 4);
  const more = players.length - shown.length;
  return (
    <div className={cn("v-faces", red ? "fr" : "fb")}>
      {shown.map((p) => (
        <span key={p.uid}>{Array.from(p.nickname || "?")[0]}</span>
      ))}
      {more > 0 && <span className="more">+{more}</span>}
    </div>
  );
}

// ----- 상단: 우리 팀(왼쪽, 파랑) VS 상대 팀(오른쪽, 빨강) + 이번 라운드 단계 -----
export function VsHeader({
  myTeamId,
  white,
  black,
  players,
  label,
  stage = -1,
  skipIntercept,
  showScore = true,
  onOpenNotes,
  keywords,
}: {
  myTeamId: TeamId;
  white: TeamState;
  black: TeamState;
  players: Player[];
  label: string;
  stage?: number; // 0~3, -1이면 단계 줄 없음
  skipIntercept?: boolean;
  showScore?: boolean;
  onOpenNotes?: () => void;
  keywords?: string[]; // 우리 팀 단어 (라운드 중 늘 보이게)
}) {
  const oppId = otherTeamOf(myTeamId);
  const my = myTeamId === "white" ? white : black;
  const op = oppId === "white" ? white : black;
  return (
    <div className="v-stick">
      <div className="v-vs">
        <div className="v-tm">
          <Faces players={players.filter((p) => p.team === myTeamId)} />
          <b>{my.name}</b>
          {showScore && <Score team={my} />}
        </div>
        <div className="v-mid">
          <span className="v-x">VS</span>
          <small>{label}</small>
          {onOpenNotes && (
            <button type="button" className="v-notes" onClick={onOpenNotes}>
              기록지
            </button>
          )}
        </div>
        <div className="v-tm">
          <Faces players={players.filter((p) => p.team === oppId)} red />
          <b>{op.name}</b>
          {showScore && <Score team={op} />}
        </div>
      </div>
      {stage >= 0 && (
        <div className="v-steps">
          {STAGE_NAMES.map((s, i) => {
            const skip = skipIntercept && i === 2;
            const cls = i === stage ? "on" : skip ? "skip" : i < stage ? "done" : "";
            return (
              <div key={s} className={cls}>
                <i />
                <span>{s}</span>
              </div>
            );
          })}
        </div>
      )}
      {keywords && (
        <div className="v-kws">
          {[0, 1, 2, 3].map((i) => (
            <div key={i}>
              <span className="v-dn">{i + 1}</span>
              <b>{keywords[i] || "?"}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function Ban({
  small,
  children,
  sm,
  op,
  style,
}: {
  small?: string;
  children: React.ReactNode;
  sm?: boolean;
  op?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <div className={cn("v-ban", sm && "sm", op && "op")} style={style}>
      {small && <small>{small}</small>}
      {children}
    </div>
  );
}

export function WaitBox({ children, ok }: { children: React.ReactNode; ok?: boolean }) {
  return (
    <div className={cn("v-wait", ok && "ok")}>
      <i />
      <span className="min-w-0">{children}</span>
    </div>
  );
}

// ----- 암호 카드 3장: 누르고 있는 동안만 보임 -----
export function HoldCards({
  code,
  keywords,
  onHoldChange,
}: {
  code: number[];
  keywords?: string[];
  onHoldChange?: (holding: boolean) => void;
}) {
  const [holding, setHolding] = useState(false);
  const setH = (v: boolean) => {
    setHolding(v);
    onHoldChange?.(v);
  };
  return (
    <button
      type="button"
      className="v-secret"
      onPointerDown={(e) => {
        e.preventDefault();
        setH(true);
      }}
      onPointerUp={() => setH(false)}
      onPointerLeave={() => setH(false)}
      onPointerCancel={() => setH(false)}
      onContextMenu={(e) => e.preventDefault()}
      onBlur={() => setH(false)}
    >
      <div className={cn("v-flip", !holding && "hide")}>
        {code.map((n, i) => (
          <span key={i}>
            {holding ? n : ""}
            {holding && keywords && <em>{keywords[n - 1]}</em>}
          </span>
        ))}
      </div>
      <div className="hint">{holding ? "손을 떼면 다시 숨겨요" : "카드를 누르고 있으면 보여요"}</div>
    </button>
  );
}

// ----- 단서 + 번호 4개 고르기 -----
export function GuessCard({
  clues,
  picks,
  op,
  onPick,
  disabled,
}: {
  clues: string[];
  picks: number[];
  op?: boolean;
  onPick?: (clueIdx: number, n: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className={cn("v-card", op && "op")}>
      {clues.map((clue, i) => (
        <div key={i} className="v-cl">
          <span className="w">{clue}</span>
          {[1, 2, 3, 4].map((n) => {
            const on = picks[i] === n;
            const used = !on && picks.some((p, j) => j !== i && p === n);
            return (
              <button
                key={n}
                type="button"
                disabled={disabled}
                onClick={() => onPick?.(i, n)}
                className={cn(on && "on", used && "used")}
              >
                {n}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ----- 지난 단서: 라운드 기록에서 번호별로 (최신이 위) -----
export type ClueHist = { c: string; r: number }[][]; // [번호0~3][...]

export function buildHistory(rounds: Round[], team: TeamId): ClueHist {
  const h: ClueHist = [[], [], [], []];
  for (const r of rounds) {
    const d = r[team];
    if (!d || !codeRevealed(r, team) || !d.clues || d.clues.length !== 3) continue;
    d.clues.forEach((c, i) => {
      const n = d.code[i];
      if (n >= 1 && n <= 4 && c) h[n - 1].push({ c, r: r.roundNumber });
    });
  }
  return h.map((l) => l.sort((a, b) => b.r - a.r));
}

// 예전 데이터(clueAccumulation)만 있을 때 대비
export function historyFromAccumulation(acc: Record<string, string[]>): ClueHist {
  return [1, 2, 3, 4].map((n) => (acc[String(n)] || []).slice().reverse().map((c) => ({ c, r: 0 })));
}

export function ClueBox({
  hist,
  keywords,
  op,
}: {
  hist: ClueHist;
  keywords?: string[];
  op?: boolean;
}) {
  const latest = Math.max(0, ...hist.flat().map((x) => x.r));
  return (
    <div className={cn("v-dk", op && "op")}>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="v-dc">
          <div className="v-dhd">
            <span className="v-dn">{i + 1}</span>
            {!op && keywords && <b>{keywords[i]}</b>}
          </div>
          <div className="v-dl">
            {hist[i].map((x, j) => (
              <span key={j} className={cn(latest > 0 && x.r === latest && "new")}>
                <s>{x.c}</s>
                {x.r > 0 && <em>R{x.r}</em>}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// 우리팀 단서 / 상대팀 단서 탭
export function ClueTabs({
  myHist,
  opHist,
  myKeywords,
  defaultTab = "me",
}: {
  myHist: ClueHist;
  opHist: ClueHist;
  myKeywords: string[];
  defaultTab?: "me" | "op";
}) {
  const [tab, setTab] = useState<"me" | "op">(defaultTab);
  return (
    <div>
      <div className="v-ktabs">
        <button type="button" className={cn(tab === "me" && "on")} onClick={() => setTab("me")}>
          우리팀 단서
        </button>
        <button type="button" className={cn("op", tab === "op" && "on")} onClick={() => setTab("op")}>
          상대팀 단서
        </button>
      </div>
      {tab === "me" ? (
        <ClueBox hist={myHist} keywords={myKeywords} />
      ) : (
        <ClueBox hist={opHist} op />
      )}
    </div>
  );
}

export const PenIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="#3a2a00" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 20h4L19 9l-4-4L4 16z" />
    <path d="M13.5 6.5l4 4" />
  </svg>
);

// 라운드 단계 → 상단 단계 칸 번호
export function stageNo(stage: string): number {
  return stage === "encrypting" ? 0 : stage === "decode" ? 1 : stage === "intercept" ? 2 : 3;
}
