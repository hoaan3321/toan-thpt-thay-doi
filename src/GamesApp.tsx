import { useEffect, useState } from 'react';
import MathText from './MathText';
import { eqParams, getSession, supabaseCount, supabaseGet, type AuthSession } from './supabase';
import { LEVELS, type Question } from './types';
import { ENGLISH_LESSONS, GAME_MODES, SCHOOL_LEVELS, gradeLabel, stripOptionPrefix, stripSourcePrefix } from './App';

interface EnglishQuestion { id: number; grade: number; lesson_vi: string; level: string; problem: string; options: string[]; answer: string; solution_en: string; }

export default function GamesApp() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [hasEnglish, setHasEnglish] = useState(false);
  const [schoolLevel, setSchoolLevel] = useState<string>('thpt');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const levelGrades = (SCHOOL_LEVELS.find((l) => l.key === schoolLevel) ?? SCHOOL_LEVELS[2]).grades as unknown as number[];
  useEffect(() => { const sess = getSession(); setSession(sess); if (sess?.user?.id) { void (async () => { try { const p = eqParams({ user_id: sess.user!.id }); p.set('select', '*'); const rows = await supabaseGet<{ role: string; full_access: boolean; english_access: boolean; trial_ends_at: string }[]>('profiles', p, true); const pr = rows[0]; setHasEnglish(!!pr && (pr.role === 'admin' || pr.full_access || pr.english_access || new Date(pr.trial_ends_at).getTime() > Date.now())); } catch { /* ignore */ } })(); } }, []);
  function correctIndexOf(correct: string, options: string[]): number {
    const c = String(correct || '').trim();
    const m = c.match(/^[A-D]/i);
    if (m) return 'ABCD'.indexOf(m[0].toUpperCase());
    const norm = (x: string) => x.replace(/^[A-D][.)]\s*/i, '').replace(/\$/g, '').trim().toLowerCase();
    const idx = options.findIndex((o) => norm(o) === norm(c) || norm(o).includes(norm(c)) || norm(c).includes(norm(o)));
    return idx >= 0 ? idx : 0;
  }
const [gameModeId, setGameModeId] = useState<string>('tug');
  const [view, setView] = useState<'home' | 'setup' | 'play'>('home');
  const [toolId, setToolId] = useState<string>('tug');
  const [vsWin, setVsWin] = useState(5);
  const [zombieSpeed, setZombieSpeed] = useState(4);
  const TOOLS = [...GAME_MODES.map((m) => ({ id: m.id as string, name: m.name as string, icon: m.icon as string, desc: m.desc as string, game: true })), { id: 'names', name: 'Gọi Tên Ngẫu Nhiên', icon: '🎡', desc: 'Vòng quay, đua vịt, đua bi, bắt vịt 3D, người lái đò, ống kính may mắn', game: false }, { id: 'timer', name: 'Đồng Hồ Đếm Ngược', icon: '⏰', desc: '10 kiểu đồng hồ lớp học: vòng tròn, bom hẹn giờ, đồng hồ cát…', game: false }, { id: 'mindmap', name: 'Sơ Đồ Tư Duy', icon: '🧠', desc: 'Gõ từ khóa để gọi nhánh mọc ra khi trình chiếu', game: false }, { id: 'gallery', name: 'Phòng Tranh 3D', icon: '🖼️', desc: 'Tham quan hành lang tranh 3D', game: false }, { id: 'video', name: 'Video Tương Tác', icon: '🎬', desc: 'Video dừng tại mốc để hiện câu hỏi', game: false }, { id: 'image', name: 'Ảnh Tương Tác', icon: '📍', desc: 'Bấm điểm chạm trên ảnh để trả lời', game: false }, { id: 'journey', name: 'Hành Trình Học Tập', icon: '🗺️', desc: 'Vượt từng ải trên bản đồ bằng bộ đề', game: false }, { id: 'custom', name: 'Game Tự Tạo', icon: '🧩', desc: 'Dán mã HTML để chạy game riêng', game: false }, { id: 'noise', name: 'Rồng Ngủ Quản Lý Lớp', icon: '🐉', desc: 'Rồng ngủ khi lớp yên tĩnh, thức khi ồn', game: false }];
  const selectedTool = TOOLS.find((x) => x.id === toolId) ?? TOOLS[0];
  const [nameList, setNameList] = useState('');
  const [pickedName, setPickedName] = useState('');
  const [classTimer, setClassTimer] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [tugA, setTugA] = useState(0); const [tugB, setTugB] = useState(0); const [tugPull, setTugPull] = useState(0); const [freezeA, setFreezeA] = useState(0); const [freezeB, setFreezeB] = useState(0);
  const [vsPush, setVsPush] = useState(0); const [vsLock, setVsLock] = useState<[boolean, boolean]>([false, false]); const [vsScore, setVsScore] = useState<[number, number]>([0, 0]);
  const [mineRow, setMineRow] = useState(0); const [mineHit, setMineHit] = useState<number[]>([]);
  const [zombiePos, setZombiePos] = useState(0);
  const [turnPos, setTurnPos] = useState<number[]>([0, 0, 0, 0]); const [turnPlayer, setTurnPlayer] = useState(0); const [dice, setDice] = useState(0);
  const [matchSel, setMatchSel] = useState(-1); const [matchDone, setMatchDone] = useState<number[]>([]); const [matchOrder, setMatchOrder] = useState<number[]>([]);
  const [flashFlipped, setFlashFlipped] = useState(false); const [flashKnown, setFlashKnown] = useState(0);
  const [tiltSel, setTiltSel] = useState(0); const [pacedReveal, setPacedReveal] = useState(false);
  const [nameStyle, setNameStyle] = useState('wheel'); const [racePos, setRacePos] = useState<number[]>([]);
  const [paperVotes, setPaperVotes] = useState<number[]>([0, 0, 0, 0]); const [paperReveal, setPaperReveal] = useState(false);
  const [mindCenter, setMindCenter] = useState('Toán học'); const [mindBranches, setMindBranches] = useState<string[]>([]); const [mindInput, setMindInput] = useState('');
  const [galleryAngle, setGalleryAngle] = useState(0);
  const [videoUrl, setVideoUrl] = useState(''); const [videoQ, setVideoQ] = useState('');
  const [imageUrl, setImageUrl] = useState(''); const [imageQ, setImageQ] = useState(''); const [imageShowQ, setImageShowQ] = useState(false);
  const [noise, setNoise] = useState(0); const [timerStyle, setTimerStyle] = useState('⏰');
  const [customHtml, setCustomHtml] = useState(''); const [customRun, setCustomRun] = useState(false);
  const [wordFound, setWordFound] = useState<number[]>([]);
  const [tugScore, setTugScore] = useState<[number, number]>([0, 0]); const [tugWin, setTugWin] = useState(3); const [tugTime, setTugTime] = useState(120); const [teamNames, setTeamNames] = useState<[string, string]>(['Đội Xanh', 'Đội Đỏ']);
  const [bag, setBag] = useState(6); const [starScore, setStarScore] = useState<[number, number]>([0, 0]); const [starLock, setStarLock] = useState<[boolean, boolean]>([false, false]);
  const [puzzleOpen, setPuzzleOpen] = useState<boolean[]>([]); const [puzzleTile, setPuzzleTile] = useState(-1);
  const [trainPlaced, setTrainPlaced] = useState<number[]>([]); const [trainMsg, setTrainMsg] = useState('');
  const [turnPhase, setTurnPhase] = useState<'roll' | 'answer'>('roll');
  const [flyPicked, setFlyPicked] = useState<string[]>([]);
  const [crossRow, setCrossRow] = useState(-1); const [crossDone, setCrossDone] = useState<number[]>([]);
  const [heroPos, setHeroPos] = useState<[number, number]>([0, 4]); const [heroLetters, setHeroLetters] = useState(0); const [heroFight, setHeroFight] = useState(-1);
  const [timerCustom, setTimerCustom] = useState('');
  const [gameLang, setGameLang] = useState<'vi' | 'en'>('vi');
  const [gameGrade, setGameGrade] = useState(10);
  const [gameLevel, setGameLevel] = useState('');
  const [gameLesson, setGameLesson] = useState('');
  const [gameQs, setGameQs] = useState<{ content: string; options: string[]; correctIndex: number; explanation: string; meta: string }[]>([]);
  const [gameIdx, setGameIdx] = useState(0);
  const [gameScore, setGameScore] = useState(0);
  const [gameStreak, setGameStreak] = useState(0);
  const [gameLives, setGameLives] = useState(3);
  const [gameTimeLeft, setGameTimeLeft] = useState(20);
  const [gamePicked, setGamePicked] = useState<number | null>(null);
  const [gameDone, setGameDone] = useState(false);
  const [gameCorrect, setGameCorrect] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [gameBest, setGameBest] = useState<Record<string, number>>(() => { try { return JSON.parse(localStorage.getItem('game-best') || '{}'); } catch { return {}; } });
function playSound(kind: 'correct' | 'wrong' | 'win' | 'click') {
    if (!soundOn) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const notes: Record<string, number[]> = { correct: [880, 1320], wrong: [220, 160], win: [523, 659, 784, 1047], click: [600] };
      notes[kind].forEach((f, i) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.value = f; o.type = kind === 'wrong' ? 'sawtooth' : 'sine'; g.gain.value = 0.12; o.connect(g); g.connect(ctx.destination); o.start(ctx.currentTime + i * 0.09); o.stop(ctx.currentTime + i * 0.09 + 0.16); });
    } catch { /* sound optional */ }
  }

  async function startGame(modeId: string) {
    const mode = GAME_MODES.find((m) => m.id === modeId) ?? GAME_MODES[0];
    setGameModeId(modeId); setLoading(true); setError(''); setGameDone(false); setGamePicked(null); setGameIdx(0); setGameScore(0); setGameStreak(0); setGameCorrect(0); setGameLives('lives' in mode ? mode.lives : 99); setGameTimeLeft(mode.seconds); setTugA(0); setTugB(0); setTugPull(0); setFreezeA(0); setFreezeB(0); setVsPush(0); setVsLock([false, false]); setVsScore([0, 0]); setMineRow(0); setMineHit([]); setZombiePos(0); setTurnPos([0, 0, 0, 0]); setTurnPlayer(0); setDice(0); setMatchSel(-1); setMatchDone([]); setMatchOrder([0, 1, 2, 3].sort(() => Math.random() - 0.5)); setFlashFlipped(false); setFlashKnown(0); setTiltSel(0); setPacedReveal(false); setTugTime(120); setTugScore([0, 0]); setBag(6); setStarScore([0, 0]); setStarLock([false, false]); setPuzzleOpen([]); setPuzzleTile(-1); setTrainPlaced([]); setTrainMsg(''); setTurnPhase('roll'); setFlyPicked([]); setCrossRow(-1); setCrossDone([]); setHeroPos([0, 4]); setHeroLetters(0); setHeroFight(-1);
    try {
      if (gameLang === 'en' && !hasEnglish) { setError('Toán tiếng Anh cần quyền truy cập hoặc đang dùng thử.'); return; }
      const table = gameLang === 'en' ? 'english_questions' : 'questions';
      const p = eqParams({ grade: gameGrade, qtype: 'single', level: gameLevel || undefined, ...(gameLang === 'en' ? { lesson_vi: gameLesson || undefined } : { lesson: gameLesson || undefined }) });
      const total = await supabaseCount(table, p, gameLang === 'en');
      if (!total) { setError('Chưa có câu trắc nghiệm khớp lựa chọn.'); return; }
      p.set('select', '*'); p.set('limit', '60'); p.set('offset', String(Math.floor(Math.random() * Math.max(1, total - 60))));
      if (gameLang === 'en') {
        const rows = await supabaseGet<EnglishQuestion[]>(table, p, true);
        setGameQs([...rows].sort(() => Math.random() - 0.5).filter((r) => r.options?.length >= 2).slice(0, modeId === 'tug' ? 12 : 6).map((r) => ({ content: r.problem, options: r.options, correctIndex: correctIndexOf(r.answer, r.options), explanation: r.solution_en, meta: `${r.lesson_vi} • ${r.level}` })));
      } else {
        const rows = await supabaseGet<Question[]>(table, p);
        setGameQs([...rows].sort(() => Math.random() - 0.5).filter((r) => r.options?.length >= 2).slice(0, modeId === 'tug' ? 12 : 6).map((r) => ({ content: stripSourcePrefix(r.content), options: r.options.map(stripOptionPrefix), correctIndex: correctIndexOf(r.correct, r.options), explanation: r.explanation || `Đáp án: ${r.correct}`, meta: `${r.lesson || ''} • ${r.level}` })));
      }
      playSound('click');
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

function finishGame(score: number, correct: number) {
    setGameScore(score); setGameCorrect(correct); setGameDone(true); playSound('win');
    setGameBest((prev) => { const next = { ...prev, [gameModeId]: Math.max(prev[gameModeId] ?? 0, score) }; localStorage.setItem('game-best', JSON.stringify(next)); return next; });
  }
  function answerTug(team: 0 | 1, i: number) {
    if (gameDone) return;
    const half = Math.ceil(gameQs.length / 2);
    const q = team === 0 ? gameQs[tugA] : gameQs[half + tugB];
    if (!q) return;
    if (team === 0 && freezeA > 0) return;
    if (team === 1 && freezeB > 0) return;
    const ok = i === q.correctIndex;
    if (ok) {
      playSound('correct');
      const pull = tugPull + (team === 0 ? -1 : 1);
      setTugPull(pull);
      setTugScore(team === 0 ? [tugScore[0] + 1, tugScore[1]] : [tugScore[0], tugScore[1] + 1]);
      setTugA(tugA + 1); setTugB(tugB + 1);
      if (Math.abs(pull) >= tugWin) { finishGame(100, tugA + tugB + 1); return; }
    } else {
      playSound('wrong');
      if (team === 0) setFreezeA(3); else setFreezeB(3);
    }
    if (tugA + tugB + 1 >= gameQs.length) finishGame(Math.abs(tugPull) * 100, tugA + tugB + 1);
  }
  function answerVersus(player: 0 | 1, i: number) {
    if (gameDone || vsLock[player] || !gameQs[gameIdx]) return;
    const ok = i === gameQs[gameIdx].correctIndex;
    if (ok) {
      playSound('correct');
      const sc: [number, number] = [vsScore[0] + (player === 0 ? 1 : 0), vsScore[1] + (player === 1 ? 1 : 0)];
      setVsScore(sc);
      const push = vsPush + (player === 0 ? -1 : 1);
      setVsPush(push); setVsLock([false, false]);
      if (Math.abs(push) >= vsWin || gameIdx + 1 >= gameQs.length) { finishGame(Math.max(sc[0], sc[1]) * 100, sc[0] + sc[1]); return; }
      setGameIdx(gameIdx + 1);
    } else {
      playSound('wrong');
      const lock: [boolean, boolean] = [vsLock[0] || player === 0, vsLock[1] || player === 1];
      setVsLock(lock);
      if (lock[0] && lock[1]) { setVsLock([false, false]); if (gameIdx + 1 >= gameQs.length) finishGame(Math.max(vsScore[0], vsScore[1]) * 100, vsScore[0] + vsScore[1]); else setGameIdx(gameIdx + 1); }
    }
  }
  function answerMine(i: number) {
    if (gameDone || !gameQs[gameIdx]) return;
    if (i === gameQs[gameIdx].correctIndex) {
      playSound('correct');
      const row = mineRow + 1; setMineRow(row); setGameCorrect(gameCorrect + 1); setGameScore(gameScore + 100);
      if (row >= 5 || gameIdx + 1 >= gameQs.length) { finishGame(gameScore + 100, gameCorrect + 1); return; }
      setGameIdx(gameIdx + 1);
    } else {
      playSound('wrong'); setMineHit([...mineHit, mineRow * 4 + i]);
      const lives = gameLives - 1; setGameLives(lives);
      if (lives <= 0) finishGame(gameScore, gameCorrect);
    }
  }
  function answerZombie(i: number) {
    if (gameDone || gamePicked !== null || !gameQs[gameIdx]) return;
    const ok = i === gameQs[gameIdx].correctIndex;
    setGamePicked(i);
    if (ok) { playSound('correct'); setZombiePos(Math.max(0, zombiePos - 35)); setGameScore(gameScore + 100); setGameCorrect(gameCorrect + 1); } else { playSound('wrong'); setZombiePos(Math.min(100, zombiePos + 20)); }
    setTimeout(() => { if (gameIdx + 1 >= gameQs.length) finishGame(gameScore + (ok ? 100 : 0), gameCorrect + (ok ? 1 : 0)); else { setGameIdx(gameIdx + 1); setGamePicked(null); } }, 700);
  }
  function rollTurn() {
    if (turnPhase !== 'roll') return;
    const d = 1 + Math.floor(Math.random() * 6); setDice(d); playSound('click');
    const pos = [...turnPos]; pos[turnPlayer] = Math.min(19, pos[turnPlayer] + d); setTurnPos(pos);
    if (pos[turnPlayer] >= 19) { finishGame(100, gameCorrect + 1); return; }
    if (pos[turnPlayer] % 5 === 4) setTurnPhase('answer');
    else setTurnPlayer((turnPlayer + 1) % 4);
  }
  function answerTurn(i: number) {
    if (gameDone || gamePicked !== null || !gameQs[gameIdx]) return;
    const ok = i === gameQs[gameIdx].correctIndex;
    setGamePicked(i);
    if (ok) { playSound('correct'); setGameCorrect(gameCorrect + 1); } else { playSound('wrong'); const pos = [...turnPos]; pos[turnPlayer] = Math.max(0, pos[turnPlayer] - 2); setTurnPos(pos); }
    setTimeout(() => { setTurnPhase('roll'); setTurnPlayer((turnPlayer + 1) % 4); setGamePicked(null); if (gameIdx + 1 < gameQs.length) setGameIdx(gameIdx + 1); }, 900);
  }
  function answerStars(player: 0 | 1, i: number) {
    if (gameDone || starLock[player] || !gameQs[gameIdx]) return;
    const ok = i === gameQs[gameIdx].correctIndex;
    if (ok) {
      playSound('correct');
      const sc: [number, number] = [...starScore] as [number, number];
      if (bag > 0) { sc[player] += 1; setBag(bag - 1); } else { sc[player] += 1; sc[1 - player] = Math.max(0, sc[1 - player] - 1); }
      setStarScore(sc); setStarLock([false, false]);
      if (gameIdx + 1 >= gameQs.length) { finishGame(Math.max(sc[0], sc[1]) * 17, sc[0] + sc[1]); return; }
      setGameIdx(gameIdx + 1);
    } else {
      playSound('wrong');
      const lock: [boolean, boolean] = [starLock[0] || player === 0, starLock[1] || player === 1];
      setStarLock(lock);
      if (lock[0] && lock[1]) { setStarLock([false, false]); if (gameIdx + 1 >= gameQs.length) finishGame(Math.max(starScore[0], starScore[1]) * 17, starScore[0] + starScore[1]); else setGameIdx(gameIdx + 1); }
    }
  }
  function answerMatch(rightQ: number) {
    if (matchSel < 0 || matchDone.includes(rightQ)) return;
    if (rightQ === matchSel) { playSound('correct'); const done = [...matchDone, rightQ]; setMatchDone(done); setMatchSel(-1); setGameScore(gameScore + 100); if (done.length >= 4) finishGame(gameScore + 100, 4); }
    else playSound('wrong');
  }
  function answerFlash(known: boolean) {
    const k = flashKnown + (known ? 1 : 0); setFlashKnown(k); setFlashFlipped(false);
    if (gameIdx + 1 >= Math.min(10, gameQs.length)) finishGame(k * 100, k); else setGameIdx(gameIdx + 1);
  }

  function answerGame(i: number) {
    if (gamePicked !== null || gameDone || !gameQs[gameIdx]) return;
    const mode = GAME_MODES.find((m) => m.id === gameModeId) ?? GAME_MODES[0];
    const ok = i === gameQs[gameIdx].correctIndex;
    setGamePicked(i);
    let score = gameScore; let lives = gameLives; let streak = gameStreak; let correct = gameCorrect;
    if (ok) {
      correct += 1; streak += 1;
      let pts = Math.round(100 / Math.max(1, gameQs.length));
      if (mode.id === 'fruit' || mode.id === 'zombie' || mode.id === 'flying') pts += gameTimeLeft * 10;
      if (mode.id === 'versus' || mode.id === 'tug') pts += streak * 20;
      if (mode.id === 'turn') pts *= 1 + Math.floor(Math.random() * 3);
      if (mode.id === 'treasure' || mode.id === 'crossword') pts += Math.floor(Math.random() * 101);
      score += pts; playSound('correct');
    } else {
      streak = 0; lives -= 1; playSound('wrong');
    }
    setGameScore(score); setGameStreak(streak); setGameLives(lives); setGameCorrect(correct);
    if ('manual' in mode && mode.manual) return;
    setTimeout(() => {
      if (lives <= 0 || gameIdx + 1 >= gameQs.length) {
        setGameDone(true); playSound('win');
        setGameBest((prev) => { const next = { ...prev, [mode.id]: Math.max(prev[mode.id] ?? 0, score) }; localStorage.setItem('game-best', JSON.stringify(next)); return next; });
      } else {
        setGameIdx(gameIdx + 1); setGamePicked(null);
        if (!('total' in mode && mode.total)) setGameTimeLeft(mode.seconds);
      }
    }, 1000);
  }

  function nextGameQuestion() {
    if (gameLives <= 0 || gameIdx + 1 >= gameQs.length) {
      setGameDone(true); playSound('win');
      setGameBest((prev) => { const next = { ...prev, [gameModeId]: Math.max(prev[gameModeId] ?? 0, gameScore) }; localStorage.setItem('game-best', JSON.stringify(next)); return next; });
    } else { setGameIdx(gameIdx + 1); setGamePicked(null); }
  }

  useEffect(() => {
    if (gameModeId !== 'tug' || gameDone || !gameQs.length) return;
    const t = setInterval(() => { setFreezeA((v) => Math.max(0, v - 1)); setFreezeB((v) => Math.max(0, v - 1)); setTugTime((v) => { if (v <= 1) { setTimeout(() => finishGame(Math.abs(tugPull) * 10, tugA + tugB), 0); return 0; } return v - 1; }); }, 1000);
    return () => clearInterval(t);
  }, [gameModeId, gameDone]);

  useEffect(() => {
    if (gameModeId !== 'zombie' || gameDone || !gameQs.length) return;
    const t = setInterval(() => setZombiePos((v) => {
      const next = v + zombieSpeed;
      if (next >= 100) { setGameLives((lv) => { const nl = lv - 1; if (nl <= 0) setTimeout(() => finishGame(gameScore, gameCorrect), 0); return nl; }); return 0; }
      return next;
    }), 700);
    return () => clearInterval(t);
  }, [gameModeId, gameDone, gameQs.length, gameScore, gameCorrect]);

  useEffect(() => {
    if (!gameQs.length || gameDone) return;
    const handler = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (gameModeId === 'tug') {
        const aMap: Record<string, number> = { q: 0, w: 1, a: 2, s: 3 };
        const bMap: Record<string, number> = { o: 0, p: 1, k: 2, l: 3 };
        if (key in aMap) answerTug(0, aMap[key]);
        if (key in bMap) answerTug(1, bMap[key]);
      }
      if (gameModeId === 'tilt') {
        if (e.key === 'ArrowLeft') setTiltSel((v) => (v + 3) % 4);
        if (e.key === 'ArrowRight') setTiltSel((v) => (v + 1) % 4);
        if (e.key === 'Enter') answerGame(tiltSel);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

useEffect(() => {
    if (!timerRunning || classTimer <= 0) return;
    const t = setInterval(() => setClassTimer((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(t);
  }, [timerRunning, classTimer]);

  useEffect(() => {
    if (!gameQs.length || gameDone || gamePicked !== null) return;
    const mode = GAME_MODES.find((m) => m.id === gameModeId) ?? GAME_MODES[0];
    if ('manual' in mode && mode.manual) return;
    const t = setInterval(() => setGameTimeLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(t);
  }, [gameQs, gameDone, gamePicked, gameIdx]);

  useEffect(() => {
    const mode = GAME_MODES.find((m) => m.id === gameModeId) ?? GAME_MODES[0];
    if (gameQs.length && !gameDone && gamePicked === null && gameTimeLeft === 0 && !('manual' in mode && mode.manual)) answerGame(-1);
  }, [gameTimeLeft]);

  return (
    <div className="app-shell">
      <header className="topbar"><div className="brand"><strong>🎮 Trò chơi Toán học</strong><span>Toán Thầy Đôi - Love Math</span></div><a href="/">Về trang chính</a></header>
            {error && <p className="notice">{error}</p>}
      {loading && <p className="muted">Đang tải câu hỏi…</p>}
<main className="no-print">
          {view === 'home' && <>
            <section className="games-hero"><h2>🎮 Trò chơi & công cụ lớp học</h2><p>Chọn một trò chơi hoặc công cụ để bắt đầu. Câu hỏi lấy từ ngân hàng Toán theo cấp, lớp, bài và mức độ.</p></section>
            <div className="tool-grid">{TOOLS.map((m, i) => <article key={m.id} className="tool-card" style={{ background: ['linear-gradient(135deg,#e0f2fe,#fef9c3)', 'linear-gradient(135deg,#fce7f3,#e0e7ff)', 'linear-gradient(135deg,#dcfce7,#fef9c3)', 'linear-gradient(135deg,#ffedd5,#fce7f3)'][i % 4] }}><span className="tool-badge">{i % 5 === 0 ? 'NỔI BẬT' : i % 7 === 0 ? 'MỚI' : ''}</span><span className="game-3d-icon">{m.icon}</span><strong>{m.name}</strong><small>{m.desc}</small>{gameBest[m.id] ? <small>Kỷ lục: {gameBest[m.id]}</small> : null}<button className="primary" onClick={() => { setToolId(m.id); if (m.game) setGameModeId(m.id); setView('setup'); }}>Bắt đầu</button></article>)}</div>
          </>}
          {view === 'setup' && <div className="setup-layout">
            <aside className="setup-side">
              <button onClick={() => setView('home')}>⬅️ Tất cả trò chơi</button>
              <section className="card"><h3>Bài học của tôi</h3><p className="muted">{selectedTool.icon} {selectedTool.name}</p><p className="muted">{gradeLabel(gameGrade)} • {gameLesson || 'Tất cả bài'} • {gameLevel || 'Mọi mức độ'}</p></section>
              <section className="card"><h3>Tạo bài mới</h3>
                <div className="filters" role="tablist" aria-label="Cấp học">{SCHOOL_LEVELS.map((l) => <button key={l.key} className={schoolLevel === l.key ? 'primary' : ''} onClick={() => { setSchoolLevel(l.key); setGameGrade((l.grades as unknown as number[])[0]); setGameLesson(''); }}>{l.label}</button>)}</div>
                <label>Ngôn ngữ<select value={gameLang} onChange={(e) => setGameLang(e.target.value as 'vi' | 'en')}><option value="vi">Tiếng Việt</option><option value="en">Tiếng Anh</option></select></label>
                <label>Lớp<select value={gameGrade} onChange={(e) => setGameGrade(Number(e.target.value))}>{levelGrades.map((g) => <option key={g} value={g}>{gradeLabel(g)}</option>)}</select></label>
                <label>Mức độ<select value={gameLevel} onChange={(e) => setGameLevel(e.target.value)}><option value="">Tất cả</option>{LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}</select></label>
                <label>Bài<select value={gameLesson} onChange={(e) => setGameLesson(e.target.value)}><option value="">Tất cả bài</option>{ENGLISH_LESSONS[gameGrade].map((l) => <option key={l} value={l}>{l}</option>)}</select></label>
                <button onClick={() => setSoundOn(!soundOn)}>{soundOn ? '🔊 Âm thanh đúng/sai: Bật' : '🔇 Âm thanh đúng/sai: Tắt'}</button>
              </section>
              <section className="card"><h3>Hướng dẫn</h3><p className="muted">{selectedTool.desc}. Bản chạy thử gồm 6 câu, điểm tối đa 100.</p></section>
            </aside>
            <div className="setup-main">
              <section className="card stage-preview"><span style={{ fontSize: 72 }}>{selectedTool.icon}</span><h2>{selectedTool.name}</h2><p className="muted">{selectedTool.desc}</p>
                {selectedTool.id === 'tug' && <div className="filters"><input value={teamNames[0]} onChange={(e) => setTeamNames([e.target.value, teamNames[1]])} /><input value={teamNames[1]} onChange={(e) => setTeamNames([teamNames[0], e.target.value])} /><label>Thời gian trận: 120 giây</label><label>Hơn thắng ngay<select value={tugWin} onChange={(e) => setTugWin(Number(e.target.value))}><option value={3}>3 điểm</option><option value={5}>5 điểm</option><option value={8}>8 điểm</option></select></label><label>Đóng băng khi sai: 3 giây</label></div>}
                {selectedTool.id === 'versus' && <div className="filters"><label>Số bước để thắng<select value={vsWin} onChange={(e) => setVsWin(Number(e.target.value))}><option value={3}>3 bước</option><option value={5}>5 bước</option><option value={8}>8 bước</option></select></label><label>Đóng băng khi sai: 3 giây</label></div>}
                {selectedTool.id === 'zombie' && <div className="filters"><label>Tốc độ zombie<select value={zombieSpeed} onChange={(e) => setZombieSpeed(Number(e.target.value))}><option value={2}>Chậm</option><option value={4}>Vừa</option><option value={7}>Nhanh</option></select></label></div>}
                {selectedTool.game ? <div className="card"><h3>Bản Chạy Thử</h3><p className="muted">6 câu hỏi từ ngân hàng • Điểm tối đa 100 • Mỗi câu đúng khoảng 17 điểm</p><button className="primary" onClick={() => { setView('play'); void startGame(selectedTool.id); }}>▶️ Chạy thử</button></div> : <p className="muted">Công cụ lớp học — dùng ngay bên dưới.</p>}
              </section>
            </div>
          </div>}
          {view === 'play' && <div className="play-bar"><button onClick={() => setView('setup')}>⬅️ Thoát</button><strong>{selectedTool.icon} {selectedTool.name}</strong><span>Câu {Math.min(gameIdx + 1, Math.max(1, gameQs.length))}/{gameQs.length || 6} • Điểm: {gameScore}</span><button onClick={() => document.documentElement.requestFullscreen?.()}>⛶ Toàn màn hình</button></div>}

          
          <div className="grid">
            {view === 'setup' && toolId === 'names' && <section className="card">
              <h3>🎡 Gọi tên ngẫu nhiên</h3>
              <div className="filters">{[['wheel', 'Vòng quay'], ['duck', 'Đua vịt'], ['marble', 'Đua bi'], ['catch', 'Bắt vịt 3D'], ['ferry', 'Người lái đò'], ['lens', 'Ống kính may mắn'], ['pair', 'Ghép cặp']].map(([v, l]) => <button key={v} className={nameStyle === v ? 'primary' : ''} onClick={() => setNameStyle(v)}>{l}</button>)}</div>
              <textarea value={nameList} onChange={(e) => setNameList(e.target.value)} placeholder="Nhập danh sách học sinh, mỗi tên một dòng" rows={4} style={{ width: '100%' }} />
              <div className="filters"><button className="primary" onClick={() => { const names = nameList.split(/\n|,/).map((x) => x.trim()).filter(Boolean); const pool = names; if (pool.length) { playSound('click'); const pick = pool[Math.floor(Math.random() * pool.length)]; setPickedName(nameStyle === 'pair' ? `${pick} + ${pool[Math.floor(Math.random() * pool.length)]}` : pick); setRacePos(pool.map(() => Math.floor(Math.random() * 80) + 10)); } }}>Bắt đầu</button>{pickedName && <strong>🎉 {pickedName}</strong>}</div>
              {(nameStyle === 'duck' || nameStyle === 'marble') && racePos.length > 0 && <div>{nameList.split(/\n|,/).map((x) => x.trim()).filter(Boolean).slice(0, 8).map((n, i) => <div key={i} className="turn-lane"><span>{nameStyle === 'duck' ? '🦆' : '🔵'} {n}</span><div className="tug-track"><div className="tug-rope" style={{ left: `${racePos[i] ?? 10}%` }}>{nameStyle === 'duck' ? '🦆' : '🔵'}</div></div></div>)}</div>}
              {nameStyle === 'wheel' && <div style={{ fontSize: 54 }} className="game-spin">🎡</div>}
              {nameStyle === 'catch' && <div style={{ fontSize: 44 }}>🦆 🦆 🦆</div>}
              {nameStyle === 'ferry' && <div style={{ fontSize: 44 }}>🛶 🌊</div>}
              {nameStyle === 'lens' && <div style={{ fontSize: 44 }}>🔍 ✨</div>}
            </section>}
            {view === 'setup' && toolId === 'timer' && <section className="card">
              <h3>⏱️ Đồng hồ đếm ngược lớp học</h3>
              <div className="filters">{[['⏰', 'Vòng tròn'], ['🔢', 'Số lật'], ['💡', 'Đèn LED'], ['⏰', 'Báo thức'], ['💣', 'Bom hẹn giờ'], ['⏳', 'Đồng hồ cát'], ['🕯️', 'Ngọn nến'], ['🏎️', 'Đường đua'], ['🍕', 'Pizza'], ['🚀', 'Tên lửa']].map(([ic, l]) => <button key={l} className={timerStyle === ic ? 'primary' : ''} onClick={() => setTimerStyle(ic)}>{ic} {l}</button>)}</div>
              <p className="big">{timerStyle} {String(Math.floor(classTimer / 60)).padStart(2, '0')}:{String(classTimer % 60).padStart(2, '0')}</p>
              <div className="filters">{[30, 60, 120, 180, 300, 600, 900].map((sec) => <button key={sec} onClick={() => { setClassTimer(sec); setTimerRunning(true); }}>{sec < 60 ? `${sec}s` : `${sec / 60}′`}</button>)}<button onClick={() => setClassTimer(classTimer + 30)}>+30 giây</button><button onClick={() => setClassTimer(classTimer + 60)}>+1 phút</button><input value={timerCustom} onChange={(e) => setTimerCustom(e.target.value)} placeholder="5, 1:30 hoặc 90s" /><button onClick={() => { const v = timerCustom.trim(); const sec = v.includes(':') ? Number(v.split(':')[0]) * 60 + Number(v.split(':')[1]) : v.endsWith('s') ? Number(v.slice(0, -1)) : Number(v) * 60; if (sec > 0) { setClassTimer(sec); setTimerRunning(true); } }}>Đặt giờ</button><button onClick={() => setTimerRunning(!timerRunning)}>{timerRunning ? 'Tạm dừng' : 'Bắt đầu'}</button><button onClick={() => { setClassTimer(0); setTimerRunning(false); }}>Đặt lại</button></div>
            </section>}
          </div>
          
          <div className="grid">
            {view === 'setup' && toolId === 'mindmap' && <section className="card"><h3>🧠 Sơ đồ tư duy</h3><div className="filters"><input value={mindCenter} onChange={(e) => setMindCenter(e.target.value)} placeholder="Chủ đề trung tâm" /><input value={mindInput} onChange={(e) => setMindInput(e.target.value)} placeholder="Ý nhánh" /><button className="primary" onClick={() => { if (mindInput.trim()) { setMindBranches([...mindBranches, mindInput.trim()]); setMindInput(''); } }}>Thêm nhánh</button></div><div className="mindmap"><strong>{mindCenter}</strong>{mindBranches.map((b, i) => <span key={i} className="mind-branch">{b}</span>)}</div></section>}
            {view === 'setup' && toolId === 'gallery' && <section className="card"><h3>🖼️ Phòng tranh 3D</h3><div className="gallery3d" style={{ transform: `perspective(600px) rotateY(${galleryAngle}deg)` }}><span>🖼️</span><span>📐</span><span>🔺</span><span>⭕</span></div><div className="filters"><button onClick={() => setGalleryAngle(galleryAngle - 30)}>⬅️ Quay trái</button><button onClick={() => setGalleryAngle(galleryAngle + 30)}>Quay phải ➡️</button></div></section>}
            {view === 'setup' && toolId === 'video' && <section className="card"><h3>🎬 Video tương tác</h3><input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="Dán link YouTube" style={{ width: '100%' }} /><input value={videoQ} onChange={(e) => setVideoQ(e.target.value)} placeholder="Câu hỏi dừng video" style={{ width: '100%' }} />{videoUrl.includes('youtube') || videoUrl.includes('youtu.be') ? <iframe title="Video tương tác" src={`https://www.youtube.com/embed/${(videoUrl.match(/(?:v=|youtu\.be\/)([\w-]{6,})/) ?? [])[1] ?? ''}`} style={{ width: '100%', height: 220, border: 0 }} allowFullScreen /> : null}{videoQ && <p className="notice">❓ {videoQ}</p>}</section>}
            {view === 'setup' && toolId === 'image' && <section className="card"><h3>🖼️ Ảnh tương tác</h3><input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="Link ảnh" style={{ width: '100%' }} /><input value={imageQ} onChange={(e) => setImageQ(e.target.value)} placeholder="Câu hỏi tại điểm chạm" style={{ width: '100%' }} />{imageUrl && <div className="image-hotspot" onClick={() => setImageShowQ(true)}><img src={imageUrl} alt="Ảnh tương tác" /><span>📍</span></div>}{imageShowQ && imageQ && <p className="notice">❓ {imageQ}</p>}</section>}
            {view === 'setup' && toolId === 'noise' && <section className="card"><h3>🐉 Rồng ngủ quản lý lớp</h3><p style={{ fontSize: 54 }}>{noise > 60 ? '🐲 Rồng thức giấc!' : '🐉 Rồng đang ngủ…'}</p><input type="range" min={0} max={100} value={noise} onChange={(e) => setNoise(Number(e.target.value))} style={{ width: '100%' }} /><p className="muted">Kéo thanh mức ồn của lớp: trên 60 rồng thức giấc.</p></section>}
            {view === 'setup' && toolId === 'crossword' && <section className="card"><h3>🔎 Ô chữ tìm từ khóa</h3><div className="wordfind">{'TOANXYZHOCABCDEF'.split('').map((ch, i) => <button key={i} className={wordFound.includes(i) ? 'primary' : ''} onClick={() => setWordFound(wordFound.includes(i) ? wordFound.filter((x) => x !== i) : [...wordFound, i])}>{ch}</button>)}</div><p className="muted">Tìm và bấm các chữ của từ “TOAN HOC”.</p></section>}
            {view === 'setup' && toolId === 'custom' && <section className="card"><h3>🧩 Game tự tạo</h3><textarea value={customHtml} onChange={(e) => setCustomHtml(e.target.value)} placeholder="Dán mã HTML của game" rows={4} style={{ width: '100%' }} /><button className="primary" onClick={() => setCustomRun(true)}>Chạy game</button>{customRun && customHtml && <iframe title="Game tự tạo" sandbox="allow-scripts" srcDoc={customHtml} style={{ width: '100%', height: 260, border: '1px solid #ddd' }} />}</section>}
            {view === 'setup' && toolId === 'journey' && <section className="card"><h3>🗺️ Hành trình học tập</h3><div className="journey">{['Chặng 1', 'Chặng 2', 'Chặng 3', 'Chặng 4', 'Đích'].map((st, i) => <span key={st} className={i <= Math.floor(gameCorrect / 3) ? 'journey-done' : ''}>{i <= Math.floor(gameCorrect / 3) ? '✅' : '⭐'} {st}</span>)}</div><p className="muted">Trả lời đúng trong các trò chơi để tiến chặng.</p></section>}
          </div>

          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'abc' && gameQs[gameIdx] && <section className="card">
            <p><strong>🤸 Thể Dục ABC</strong> • Câu {gameIdx + 1}/{gameQs.length} • Điểm: {gameScore} • Làm động tác tương ứng đáp án rồi bấm chọn</p>
            <MathText text={gameQs[gameIdx].content} />
            <div className="grid">{gameQs[gameIdx].options.map((op, i) => <button key={i} disabled={gamePicked !== null} className={gamePicked !== null && i === gameQs[gameIdx].correctIndex ? 'primary' : ''} onClick={() => answerGame(i)}><span style={{ fontSize: 34 }}>{['🙆', '🤸', '🏃', '🧎'][i % 4]}</span><br />{String.fromCharCode(65 + i)}. <MathText text={op} /></button>)}</div>
            {gamePicked !== null && <p>{gamePicked === gameQs[gameIdx].correctIndex ? '🎉 Đúng rồi!' : '😢 Chưa đúng.'} <MathText text={gameQs[gameIdx].explanation} /></p>}
          </section>}
          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'paper' && gameQs[gameIdx] && <section className="card paced-present">
            <p><strong>🃏 Chế Độ Giấy</strong> • Câu {gameIdx + 1}/{gameQs.length} • Học sinh giơ thẻ giấy A/B/C/D</p>
            <div className="paced-question"><MathText text={gameQs[gameIdx].content} /></div>
            <div className="grid">{gameQs[gameIdx].options.map((op, i) => <div key={i} className={`paced-option ${paperReveal && i === gameQs[gameIdx].correctIndex ? 'correct' : ''}`}><span style={{ fontSize: 40, fontWeight: 900 }}>{String.fromCharCode(65 + i)}</span><br /><MathText text={op} /><br /><button onClick={() => setPaperVotes(paperVotes.map((v, vi) => vi === i ? v + 1 : v))}>+1 thẻ</button> <strong>{paperVotes[i]}</strong></div>)}</div>
            {paperReveal && <p><MathText text={gameQs[gameIdx].explanation} /></p>}
            <div className="filters">{!paperReveal ? <button className="primary" onClick={() => { setPaperReveal(true); playSound('correct'); }}>Chốt đáp án</button> : <button className="primary" onClick={() => { setPaperReveal(false); setPaperVotes([0, 0, 0, 0]); nextGameQuestion(); }}>Câu tiếp theo</button>}<button onClick={() => window.print()}>In thẻ A/B/C/D</button></div>
          </section>}
          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'tug' && (() => { const half = Math.ceil(gameQs.length / 2); const qa = gameQs[tugA]; const qb = gameQs[half + tugB]; const marker = 50 + tugPull * (38 / Math.max(1, tugWin)); return <section className="tug-screen">
            <div className="tug-scoreboard"><span className="tug-score blue">🔵 {teamNames[0]}: {tugScore[0]}</span><span className="tug-clock">⏱️ {Math.floor(tugTime / 60)}:{String(tugTime % 60).padStart(2, '0')}</span><span className="tug-score red">{teamNames[1]}: {tugScore[1]} 🔴</span></div>
            <div className="tug-arena">
              <section className={`tug-panel blue ${freezeA > 0 ? 'frozen' : ''}`}><h3>🔵 {teamNames[0]}</h3>{freezeA > 0 && <p className="freeze-note">❄️ Đóng băng {freezeA}s</p>}{qa ? <><div className="tug-question"><MathText text={qa.content} /></div><div className="tug-answers">{qa.options.map((op, i) => <button key={i} disabled={freezeA > 0} onClick={() => answerTug(0, i)}><span className="key-badge">{['Q', 'W', 'A', 'S'][i]}</span><MathText text={op} /></button>)}</div></> : <p>Hết câu của đội Xanh.</p>}</section>
              <div className="tug-center">
                <div className="tug-river">
                  <div className="tug-centerline" />
                  <div className="tug-boat blue-boat" style={{ left: `${Math.max(2, marker - 34)}%` }}>🚣</div>
                  <div className="tug-boat red-boat" style={{ left: `${Math.min(88, marker + 22)}%` }}>🚣</div>
                  <div className="tug-rope-line" style={{ left: `${Math.max(2, marker - 30)}%`, width: '52%' }} />
                  <div className="tug-bow" style={{ left: `${marker}%` }}>🎀</div>
                  <div className="tug-pullers blue-pullers">🧑‍🤝‍🧑🧑‍🤝‍🧑</div>
                  <div className="tug-pullers red-pullers">🧑‍🤝‍🧑🧑‍🤝‍🧑</div>
                </div>
                <p className="tug-diff">Chênh lệch: {Math.abs(tugPull)}/{tugWin} • Hơn {tugWin} điểm thắng ngay</p>
                <p className="tug-keys">{teamNames[0]}: Q W A S • {teamNames[1]}: O P K L</p>
              </div>
              <section className={`tug-panel red ${freezeB > 0 ? 'frozen' : ''}`}><h3>🔴 {teamNames[1]}</h3>{freezeB > 0 && <p className="freeze-note">❄️ Đóng băng {freezeB}s</p>}{qb ? <><div className="tug-question"><MathText text={qb.content} /></div><div className="tug-answers">{qb.options.map((op, i) => <button key={i} disabled={freezeB > 0} onClick={() => answerTug(1, i)}><span className="key-badge">{['O', 'P', 'K', 'L'][i]}</span><MathText text={op} /></button>)}</div></> : <p>Hết câu của đội Đỏ.</p>}</section>
            </div>
          </section>; })()}
          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'versus' && gameQs[gameIdx] && <section className="card">
            <p><strong>⚔️ Game Đối Kháng</strong> • Câu {gameIdx + 1}/{gameQs.length} • Người chơi 1: {vsScore[0]} • Người chơi 2: {vsScore[1]}</p>
            <div className="tug-stage"><span>🧑 P1</span><div className="tug-track"><div className="tug-rope" style={{ left: `${50 + vsPush * 9}%` }}>⚔️</div></div><span>P2 🤖</span></div>
            <MathText text={gameQs[gameIdx].content} />
            <div className="grid">
              <section className="card"><h3>Người chơi 1 {vsLock[0] ? '🔒 Bị khóa câu này' : ''}</h3><div className="filters">{gameQs[gameIdx].options.map((op, i) => <button key={i} disabled={vsLock[0]} onClick={() => answerVersus(0, i)}>{String.fromCharCode(65 + i)}. <MathText text={op} /></button>)}</div></section>
              <section className="card"><h3>Người chơi 2 {vsLock[1] ? '🔒 Bị khóa câu này' : ''}</h3><div className="filters">{gameQs[gameIdx].options.map((op, i) => <button key={i} disabled={vsLock[1]} onClick={() => answerVersus(1, i)}>{String.fromCharCode(65 + i)}. <MathText text={op} /></button>)}</div></section>
            </div>
          </section>}
          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'mines' && gameQs[gameIdx] && <section className="card">
            <p><strong>💣 Dò Mìn</strong> • Hàng {mineRow + 1}/5 • Mạng: {gameLives} ❤️ • Chọn ô chứa đáp án đúng để tiến lên</p>
            <MathText text={gameQs[gameIdx].content} />
            <div className="mine-zones">{(() => { const q = gameQs[gameIdx]; const distractors = q.options.map((op, i) => i).filter((i) => i !== q.correctIndex).slice(0, 2); const zones = [q.correctIndex, ...distractors].sort((a, b) => ((a * 7 + gameIdx * 3) % 5) - ((b * 7 + gameIdx * 3) % 5)); return zones.map((oi, zi) => <button key={zi} className="mine-zone" onClick={() => answerMine(oi)}><span>{['A', 'B', 'C'][zi]}</span><MathText text={q.options[oi] ?? ''} /></button>); })()}</div>
            <p style={{ fontSize: 40, textAlign: 'center' }}>🪖</p>
          </section>}
          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'zombie' && gameQs[gameIdx] && <section className="card">
            <p><strong>🧟 Chặn Zombie</strong> • Câu {gameIdx + 1}/{gameQs.length} • Điểm: {gameScore} • Mạng: {gameLives} ❤️</p>
            <div className="zombie-track"><span className="zombie-run" style={{ left: `${zombiePos}%` }}>🧟</span><span className="zombie-fence">🏰</span></div>
            <MathText text={gameQs[gameIdx].content} />
            <div className="filters">{gameQs[gameIdx].options.map((op, i) => <button key={i} disabled={gamePicked !== null} className={gamePicked !== null && i === gameQs[gameIdx].correctIndex ? 'primary' : ''} onClick={() => answerZombie(i)}>🎯 {String.fromCharCode(65 + i)}. <MathText text={op} /></button>)}</div>
          </section>}
          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'turn' && gameQs[gameIdx] && <section className="card">
            <p><strong>🎲 Game Theo Lượt</strong> • Lượt của Người chơi {turnPlayer + 1} {dice ? `• Xúc xắc: ${dice}` : ''}</p>
            <div className="turn-board">{turnPos.map((pos, pi) => <div key={pi} className="turn-lane"><span>{['🔴', '🔵', '🟢', '🟡'][pi]} P{pi + 1}</span><div className="tug-track"><div className="tug-rope" style={{ left: `${(pos / 19) * 96 + 2}%` }}>{['🔴', '🔵', '🟢', '🟡'][pi]}</div></div><span>{pos}/19</span></div>)}</div>
            <div className="filters"><button className="primary" disabled={turnPhase !== 'roll'} onClick={rollTurn}>🎲 TUNG XÚC XẮC</button>{dice > 0 && <strong>Xúc xắc: {dice}</strong>}</div>
            {turnPhase === 'answer' && <><p>⚠️ Chướng ngại vật! Trả lời đúng để qua.</p><MathText text={gameQs[gameIdx].content} /><div className="filters">{gameQs[gameIdx].options.map((op, i) => <button key={i} disabled={gamePicked !== null} className={gamePicked !== null && i === gameQs[gameIdx].correctIndex ? 'primary' : ''} onClick={() => answerTurn(i)}>{String.fromCharCode(65 + i)}. <MathText text={op} /></button>)}</div></>}
          </section>}
          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'match' && <section className="card">
            <p><strong>🧲 Kéo Thả Nối Ý</strong> • Đã nối đúng {matchDone.length}/4 • Bấm một câu bên trái rồi bấm đáp án tương ứng bên phải</p>
            <div className="grid">
              <div>{gameQs.slice(0, 4).map((q, i) => <button key={i} disabled={matchDone.includes(i)} className={`match-item ${matchSel === i ? 'primary' : ''}`} onClick={() => setMatchSel(i)}>{matchDone.includes(i) ? '✅ ' : ''}<MathText text={q.content} /></button>)}</div>
              <div>{matchOrder.map((qi) => <button key={qi} disabled={matchDone.includes(qi)} className="match-item" onClick={() => answerMatch(qi)}>{matchDone.includes(qi) ? '✅ ' : ''}<MathText text={gameQs[qi]?.options[gameQs[qi].correctIndex] ?? ''} /></button>)}</div>
            </div>
          </section>}
          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'flashcards' && gameQs[gameIdx] && <section className="card">
            <p><strong>🃏 Thẻ Lật Học Nhóm</strong> • Thẻ {gameIdx + 1}/{Math.min(10, gameQs.length)} • Đã thuộc: {flashKnown}</p>
            <div className={`flash-card big-card ${flashFlipped ? 'flipped' : ''}`} onClick={() => setFlashFlipped(!flashFlipped)}>{flashFlipped ? <><p><strong>Đáp án:</strong> <MathText text={gameQs[gameIdx].options[gameQs[gameIdx].correctIndex] ?? ''} /></p><MathText text={gameQs[gameIdx].explanation} /></> : <><MathText text={gameQs[gameIdx].content} /><p className="muted">Bấm vào thẻ để lật xem đáp án</p></>}</div>
            {flashFlipped && <div className="filters"><button className="primary" onClick={() => answerFlash(true)}>Đã thuộc</button><button onClick={() => answerFlash(false)}>Chưa thuộc</button></div>}
          </section>}
          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'paced' && gameQs[gameIdx] && <section className="card paced-present">
            <p><strong>🎤 Trắc Nghiệm Theo Nhịp Độ</strong> • Câu {gameIdx + 1}/{gameQs.length}</p>
            <div className="paced-question"><MathText text={gameQs[gameIdx].content} /></div>
            <div className="grid">{gameQs[gameIdx].options.map((op, i) => <div key={i} className={`paced-option ${pacedReveal && i === gameQs[gameIdx].correctIndex ? 'correct' : ''}`}>{String.fromCharCode(65 + i)}. <MathText text={op} /></div>)}</div>
            {pacedReveal && <p><MathText text={gameQs[gameIdx].explanation} /></p>}
            <div className="filters">{!pacedReveal ? <button className="primary" onClick={() => { setPacedReveal(true); playSound('correct'); }}>Hiện đáp án</button> : <button className="primary" onClick={() => { setPacedReveal(false); nextGameQuestion(); }}>Câu tiếp theo</button>}</div>
          </section>}
          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'tilt' && gameQs[gameIdx] && <section className="card">
            <p><strong>🙆 Quiz Nghiêng Đầu</strong> • Câu {gameIdx + 1}/{gameQs.length} • Điểm: {gameScore} • Dùng phím ← → hoặc nút nghiêng để chọn, Enter để chốt</p>
            <MathText text={gameQs[gameIdx].content} />
            <div className="grid">{gameQs[gameIdx].options.map((op, i) => <div key={i} className={`paced-option ${tiltSel === i ? 'tilt-selected' : ''} ${gamePicked !== null && i === gameQs[gameIdx].correctIndex ? 'correct' : ''}`}>{String.fromCharCode(65 + i)}. <MathText text={op} /></div>)}</div>
            <div className="filters"><button onClick={() => setTiltSel((tiltSel + 3) % 4)}>⬅️ Nghiêng trái</button><button className="primary" disabled={gamePicked !== null} onClick={() => answerGame(tiltSel)}>Chốt đáp án {String.fromCharCode(65 + tiltSel)}</button><button onClick={() => setTiltSel((tiltSel + 1) % 4)}>Nghiêng phải ➡️</button></div>
            {gamePicked !== null && <p>{gamePicked === gameQs[gameIdx].correctIndex ? '🎉 Đúng rồi!' : '😢 Chưa đúng.'} <MathText text={gameQs[gameIdx].explanation} /></p>}
          </section>}
          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'puzzle' && <section className="card">
            <p><strong>🧩 Lật Mảnh Ghép</strong> • Đã mở {puzzleOpen.filter(Boolean).length}/6 • Bấm một ô để mở câu hỏi</p>
            <div className="puzzle-grid">{[0, 1, 2, 3, 4, 5].map((i) => <button key={i} disabled={puzzleOpen[i]} onClick={() => setPuzzleTile(i)}>{puzzleOpen[i] ? '🌟' : i + 1}</button>)}</div>
            {puzzleTile >= 0 && gameQs[puzzleTile] && <><MathText text={gameQs[puzzleTile].content} /><div className="filters">{gameQs[puzzleTile].options.map((op, i) => <button key={i} onClick={() => { if (i === gameQs[puzzleTile].correctIndex) { playSound('correct'); const open = [...puzzleOpen]; open[puzzleTile] = true; setPuzzleOpen(open); setPuzzleTile(-1); setGameScore(Math.round(open.filter(Boolean).length * 100 / 6)); if (open.filter(Boolean).length >= 6) finishGame(100, 6); } else playSound('wrong'); }}>{String.fromCharCode(65 + i)}. <MathText text={op} /></button>)}</div></>}
          </section>}
          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'train' && <section className="card">
            <p><strong>🚂 Đoàn Tàu Tri Thức</strong> • Kéo các toa vào đúng thứ tự: đáp án của toa trước nối câu hỏi toa sau</p>
            <div style={{ fontSize: 36 }}>🚂{trainPlaced.map((i) => <span key={i}>🚃</span>)}</div>
            <div className="filters">{gameQs.slice(0, 4).map((q, i) => <button key={i} disabled={trainPlaced.includes(i)} onClick={() => setTrainPlaced([...trainPlaced, i])}>Toa {i + 1}: <MathText text={q.options[q.correctIndex] ?? ''} /></button>)}</div>
            <div className="filters"><button onClick={() => setTrainMsg(`Gợi ý: toa tiếp theo là toa ${trainPlaced.length + 1}`)}>Gợi ý</button><button className="primary" onClick={() => { if (trainPlaced.length < 4) { setTrainMsg('Hãy đặt hết các toa rồi mới kiểm tra.'); return; } const ok = trainPlaced.every((v, i) => v === i); setTrainMsg(ok ? '🎉 Đoàn tàu hoàn chỉnh!' : 'Chưa đúng thứ tự, thử lại nhé.'); if (ok) finishGame(100, 4); }}>Kiểm tra</button><button onClick={() => setTrainPlaced([])}>Xếp lại</button></div>
            {trainMsg && <p className="notice">{trainMsg}</p>}
          </section>}
          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'flying' && gameQs[gameIdx] && (() => { const answer = (gameQs[gameIdx].options[gameQs[gameIdx].correctIndex] ?? '').replace(/\$/g, ''); const words = answer.split(/\s+/).filter(Boolean); const pool = [...words].sort((a, b) => a.localeCompare(b)); return <section className="card">
            <p><strong>🫧 Từ Ngữ Biết Bay</strong> • Câu {gameIdx + 1}/{gameQs.length} • Bắt các từ đúng thứ tự để ghép đáp án</p>
            <MathText text={gameQs[gameIdx].content} />
            <div>{pool.map((w, i) => <button key={i} className="bubble-fly" disabled={flyPicked.includes(w)} onClick={() => { if (w === words[flyPicked.length]) { playSound('correct'); const picked = [...flyPicked, w]; setFlyPicked(picked); if (picked.length >= words.length) { setGameScore(gameScore + Math.round(100 / gameQs.length)); setGameCorrect(gameCorrect + 1); setTimeout(() => { setFlyPicked([]); if (gameIdx + 1 >= gameQs.length) finishGame(gameScore + Math.round(100 / gameQs.length), gameCorrect + 1); else setGameIdx(gameIdx + 1); }, 600); } } else playSound('wrong'); }}>{w}</button>)}</div>
            <p>Đã ghép: <strong>{flyPicked.join(' ')}</strong></p>
          </section>; })()}
          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'crossword' && <section className="card">
            <p><strong>🔐 Ô Chữ Khóa Bí Mật</strong> • Bấm hàng ngang để mở câu hỏi, đúng sẽ lộ chữ của khóa</p>
            <div className="keyword-row">{'TOANHOC'.split('').map((ch, i) => <span key={i}>{crossDone.includes(i) ? ch : '?'}</span>)}</div>
            <div>{gameQs.slice(0, 6).map((q, i) => <button key={i} disabled={crossDone.includes(i)} className="match-item" onClick={() => setCrossRow(i)}>Hàng {i + 1}{crossDone.includes(i) ? ' ✅' : ''}</button>)}</div>
            {crossRow >= 0 && gameQs[crossRow] && <><MathText text={gameQs[crossRow].content} /><div className="filters">{gameQs[crossRow].options.map((op, i) => <button key={i} onClick={() => { if (i === gameQs[crossRow].correctIndex) { playSound('correct'); const done = [...crossDone, crossRow]; setCrossDone(done); setCrossRow(-1); if (done.length >= 6) finishGame(100, 6); } else playSound('wrong'); }}>{String.fromCharCode(65 + i)}. <MathText text={op} /></button>)}</div></>}
          </section>}
          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'treasure' && <section className="card">
            <p><strong>🗺️ Săn Kho Báu</strong> • Di chuyển nhân vật tới quái vật, thắng câu hỏi để thu chữ cái • Đã thu {heroLetters}/4</p>
            <div className="hero-grid">{[0, 1, 2, 3, 4].map((y) => [0, 1, 2, 3, 4].map((x) => { const monsters: [number, number][] = [[1, 1], [3, 2], [2, 0], [4, 3]]; const mi = monsters.findIndex(([mx, my]) => mx === x && my === y); const isHero = heroPos[0] === x && heroPos[1] === y; return <span key={`${x}-${y}`}>{isHero ? '🧑' : mi >= 0 && mi >= heroLetters ? '👹' : x === 4 && y === 0 ? '💎' : '·'}</span>; }))}</div>
            <div className="filters"><button onClick={() => setHeroPos([heroPos[0], Math.max(0, heroPos[1] - 1)])}>⬆️</button><button onClick={() => setHeroPos([Math.max(0, heroPos[0] - 1), heroPos[1]])}>⬅️</button><button onClick={() => setHeroPos([Math.min(4, heroPos[0] + 1), heroPos[1]])}>➡️</button><button onClick={() => setHeroPos([heroPos[0], Math.min(4, heroPos[1] + 1)])}>⬇️</button><button className="primary" onClick={() => { const monsters: [number, number][] = [[1, 1], [3, 2], [2, 0], [4, 3]]; const mi = monsters.findIndex(([mx, my]) => mx === heroPos[0] && my === heroPos[1]); setHeroFight(mi); }}>TẤN CÔNG</button></div>
            {heroFight >= 0 && gameQs[heroFight] && <><MathText text={gameQs[heroFight].content} /><div className="filters">{gameQs[heroFight].options.map((op, i) => <button key={i} onClick={() => { if (i === gameQs[heroFight].correctIndex) { playSound('correct'); const letters = heroLetters + 1; setHeroLetters(letters); setHeroFight(-1); if (letters >= 4) finishGame(100, 4); } else playSound('wrong'); }}>{String.fromCharCode(65 + i)}. <MathText text={op} /></button>)}</div></>}
          </section>}
          {view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'stars' && gameQs[gameIdx] && <section className="card">
            <p><strong>⭐ Cuộc Đua Ngôi Sao</strong> • Câu {gameIdx + 1}/{gameQs.length} • Ba lô còn {bag} sao • Giơ số ngón tay tương ứng đáp án (hoặc bấm)</p>
            <div className="tug-stage"><span>🧑 P1: {starScore[0]}⭐</span><span style={{ fontSize: 40 }}>🎒</span><span>P2: {starScore[1]}⭐ 🤖</span></div>
            <MathText text={gameQs[gameIdx].content} />
            <div className="grid">
              <section className="card"><h3>Người chơi 1 {starLock[0] ? '🔒' : ''}</h3><div className="filters">{gameQs[gameIdx].options.map((op, i) => <button key={i} disabled={starLock[0]} onClick={() => answerStars(0, i)}>{i + 1} ngón tay. <MathText text={op} /></button>)}</div></section>
              <section className="card"><h3>Người chơi 2 {starLock[1] ? '🔒' : ''}</h3><div className="filters">{gameQs[gameIdx].options.map((op, i) => <button key={i} disabled={starLock[1]} onClick={() => answerStars(1, i)}>{i + 1} ngón tay. <MathText text={op} /></button>)}</div></section>
            </div>
          </section>}
          {view === 'play' && gameQs.length > 0 && !gameDone && !['tug', 'versus', 'mines', 'zombie', 'turn', 'match', 'flashcards', 'paced', 'tilt', 'abc', 'paper', 'stars', 'puzzle', 'train', 'flying', 'crossword', 'treasure'].includes(gameModeId) && gameQs[gameIdx] && (<section className="card">
            <p><strong>{GAME_MODES.find((m) => m.id === gameModeId)?.icon} {GAME_MODES.find((m) => m.id === gameModeId)?.name}</strong> • Câu {gameIdx + 1}/{gameQs.length} • Điểm: {gameScore} • Chuỗi đúng: {gameStreak} 🔥 • Thời gian: {gameTimeLeft}s{gameLives < 90 ? ` • Mạng: ${gameLives} ❤️` : ''}</p>
            <div style={{ background: 'var(--border, #ddd)', borderRadius: 8, height: 10, overflow: 'hidden' }}><div style={{ width: `${((gameIdx + (gamePicked !== null ? 1 : 0)) / gameQs.length) * 100}%`, background: '#16a34a', height: '100%', transition: 'width .4s' }} /></div>
            <p className="muted">{gameQs[gameIdx].meta} • {GAME_MODES.find((m) => m.id === gameModeId)?.desc}</p>
            <div className="game-stage" style={{ background: 'linear-gradient(135deg,#e0f2fe,#fef9c3)', boxShadow: 'inset 0 0 45px rgba(0,0,0,.35)', minHeight: 150 }}>
              {gamePicked !== null && gamePicked === gameQs[gameIdx].correctIndex && Array.from({ length: 14 }).map((_, i) => <span key={i} className="confetti-dot" style={{ left: `${(i * 7) % 100}%`, background: ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7'][i % 5], animationDelay: `${(i % 5) * 0.06}s` }} />)}
              {gameModeId === 'puzzle' && <div className="puzzle-grid">{Array.from({ length: 9 }).map((_, i) => <span key={i}>{i < gameCorrect ? '🌟' : '🧩'}</span>)}</div>}
              {gameModeId === 'train' && <div style={{ fontSize: 40 }}>🚂{Array.from({ length: gameCorrect }).map((_, i) => <span key={i}>🚃</span>)}</div>}
              {gameModeId === 'fruit' && <div style={{ fontSize: 46 }}><span className="game-float">🍉</span> <span className="game-float">🍎</span> <span className="game-float">🍇</span> <span className="game-float">🍍</span></div>}
              {gameModeId === 'stars' && <div style={{ fontSize: 36, color: '#fff' }}>{Array.from({ length: gameCorrect }).map((_, i) => <span key={i} className="game-pop">⭐</span>)}{gameCorrect === 0 && '⭐ Giành ngôi sao đầu tiên!'}</div>}
              {gameModeId === 'flying' && <div>{gameQs[gameIdx].options.map((_, i) => <span key={i} className="bubble-fly" style={{ animationDelay: `${i * 0.25}s` }}>{String.fromCharCode(65 + i)}</span>)}</div>}
              {gameModeId === 'crossword' && <div className="keyword-row">{'TOANHOC'.split('').map((ch, i) => <span key={i}>{i < gameCorrect ? ch : '?'}</span>)}</div>}
              {gameModeId === 'treasure' && <div><div style={{ fontSize: 40 }}>🗺️ 🏝️</div><div className="keyword-row">{'KHO BAU'.split('').map((ch, i) => <span key={i}>{ch === ' ' ? ' ' : i < gameCorrect ? ch : '?'}</span>)}</div></div>}
            </div>
            <MathText text={gameQs[gameIdx].content} />
            <div className={gameModeId === 'fruit' ? 'fruit-options' : gameModeId === 'flying' ? 'bubble-options' : 'filters'}>{gameQs[gameIdx].options.map((op, i) => <button key={i} disabled={gamePicked !== null} className={gamePicked !== null && i === gameQs[gameIdx].correctIndex ? 'primary' : ''} style={{ fontSize: 17, padding: '12px 16px', borderRadius: 12, border: `2px solid ${['#ef4444', '#3b82f6', '#f59e0b', '#22c55e'][i % 4]}`, background: gamePicked !== null && i === gameQs[gameIdx].correctIndex ? '#bbf7d0' : gamePicked === i ? '#fecaca' : '#fff' }} onClick={() => answerGame(i)}>{gameModeId === 'fruit' ? ['🍉', '🍎', '🍇', '🍍'][i % 4] : ''} {String.fromCharCode(65 + i)}. <MathText text={op} /></button>)}</div>
            {gamePicked !== null && <p>{gamePicked === gameQs[gameIdx].correctIndex ? '🎉 Đúng rồi!' : '😢 Chưa đúng.'} <MathText text={gameQs[gameIdx].explanation} /></p>}
          </section>)}
          {view === 'play' && gameDone && <section className="card"><h3>🏆 Kết thúc trò chơi</h3><p>Điểm: <strong>{gameScore}</strong> • Đúng {gameCorrect}/{gameQs.length} câu • Kỷ lục: {gameBest[gameModeId] ?? gameScore}</p><button className="primary" onClick={() => void startGame(gameModeId)}>Chơi lại</button></section>}
        </main>
    </div>
  );
}
