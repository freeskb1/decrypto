"use client";
import { useEffect, useState, useRef } from "react";
import { useToast } from "@/components/ui/toast";
import { subscribeTeam, updateTeamName, goToRulesScreen } from "@/lib/game";
import type { Room, Player, TeamState, TeamId } from "@/types/game";
import { defaultTeamName, otherTeamOf } from "@/types/game";
import { Ban, PenIcon, VsFoot, VsHeader, VsLoading, VsScreen } from "./vs";

// 팀 발표: 우리 팀 이름(팀이 정함) + 팀원 + 승패 안내
export default function TeamSetup({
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
  const [editing, setEditing] = useState(false);
  const [localName, setLocalName] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const u1 = subscribeTeam(room.id, "white", setWhite);
    const u2 = subscribeTeam(room.id, "black", setBlack);
    return () => {
      u1();
      u2();
    };
  }, [room.id]);

  const myTeamId = me?.team || null;
  const myTeam = myTeamId === "white" ? white : myTeamId === "black" ? black : null;
  // 다른 팀원이 바꾸면 따라감 (내가 고치는 중이 아닐 때)
  useEffect(() => {
    if (myTeam && !editing) setLocalName(myTeam.name);
  }, [myTeam?.name, editing]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!white || !black || !me?.team || !myTeamId || !myTeam) return <VsLoading />;

  const teamId: TeamId = myTeamId;
  const handleNameChange = (val: string) => {
    setLocalName(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      updateTeamName(room.id, teamId, val);
    }, 400);
  };

  // 누구든 넘길 수 있음 (방장 폰이 꺼져도 멈추지 않게)
  const handleStart = async () => {
    try {
      await goToRulesScreen(room.id);
    } catch (e: any) {
      toast.show(e?.message || "넘기기 실패", "error");
    }
  };

  const mates = players.filter((p) => p.team === teamId);
  const opp = players.filter((p) => p.team === otherTeamOf(teamId));

  return (
    <VsScreen>
      <VsHeader myTeamId={teamId} white={white} black={black} players={players} label="READY" showScore={false} />
      <Ban small="TEAM" style={{ marginTop: 6 }}>
        우리 팀
      </Ban>

      <div className="v-tn">
        <small>팀 이름</small>
        <div className="nm">
          {editing ? (
            <input
              autoFocus
              value={localName}
              maxLength={8}
              placeholder={defaultTeamName(teamId)}
              onChange={(e) => handleNameChange(e.target.value)}
              onBlur={() => setEditing(false)}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              }}
            />
          ) : (
            <b>{myTeam.name || defaultTeamName(teamId)}</b>
          )}
          <button
            type="button"
            className="v-pen"
            aria-label={editing ? "이름 확정" : "팀 이름 바꾸기"}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? <span className="v-dh" style={{ fontSize: 15, color: "#3a2a00" }}>확인</span> : <PenIcon />}
          </button>
        </div>
      </div>

      <div className="v-mem">
        {mates.map((p) => (
          <div key={p.uid}>
            <i className={p.uid === me.uid ? "me" : ""}>{Array.from(p.nickname || "?")[0]}</i>
            {p.nickname}
            {p.uid === me.uid ? "(나)" : ""}
          </div>
        ))}
      </div>

      <div className="v-guide">
        <div>
          상대 암호를 <b>2번 맞히면</b> 승리
        </div>
        <div>
          우리 암호를 <b>2번 틀리면</b> 패배
        </div>
      </div>

      <div className="v-note">같은 팀끼리 가까이 앉아요</div>
      <div className="v-note" style={{ fontSize: 13, color: "#ffb3c1" }}>
        상대 팀: {opp.map((p) => p.nickname).join(", ")}
      </div>

      <VsFoot>
        <button type="button" className="v-gbtn" onClick={handleStart}>
          다 앉았어요
        </button>
      </VsFoot>
    </VsScreen>
  );
}
