import { useEffect, useState } from 'react';
import MathText from './MathText';
import { eqParams, getSession, supabaseCount, supabaseGet, type AuthSession } from './supabase';
import { LEVELS, type Question } from './types';
import { ENGLISH_LESSONS, GAME_MODES, SCHOOL_LEVELS, gradeLabel, stripOptionPrefix, stripSourcePrefix } from './App';

interface EnglishQuestion { id: number; grade: number; lesson_vi: string; level: string; problem: string; options: string[]; answer: string; solution_en: string; }

export default function GamesApp() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [hasEnglish, setHasEnglish] = useState(false);
  const [access, setAccess] = useState<'loading' | 'ok' | 'locked'>('loading');
  const [schoolLevel, setSchoolLevel] = useState<string>('high');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const levelGrades = (SCHOOL_LEVELS.find((l) => l.key === schoolLevel) ?? SCHOOL_LEVELS[2]).grades as unknown as number[];
  useEffect(() => { const sess = getSession(); setSession(sess); if (!sess?.user?.id) { setAccess('locked'); return; } void (async () => { try { const p = eqParams({ user_id: sess.user!.id }); p.set('select', '*'); const rows = await supabaseGet<{ role: string; full_access: boolean; english_access: boolean; trial_ends_at: string }[]>('profiles', p, true); const pr = rows[0]; const full = !!pr && (pr.role === 'admin' || pr.full_access || new Date(pr.trial_ends_at).getTime() > Date.now()); setHasEnglish(full || !!pr?.english_access); setAccess(full ? 'ok' : 'locked'); } catch { setAccess('locked'); } })(); }, []);
  function correctIndexOf(correct: string, options: string[]): number {
    const c = String(correct || '').trim();
    const m = c.match(/^([A-D])(?:[.)\s:]|$)/i);
    if (m && 'ABCD'.indexOf(m[1].toUpperCase()) < options.length) return 'ABCD'.indexOf(m[1].toUpperCase());
    const norm = (x: string) => x.replace(/^[A-D][.)]\s*/i, '').replace(/\$/g, '').replace(/\s+/g, '').trim().toLowerCase();
    const nc = norm(c);
    let idx = options.findIndex((o) => norm(o) === nc);
    if (idx < 0 && nc.length >= 3) idx = options.findIndex((o) => norm(o).length >= 3 && (norm(o).includes(nc) || nc.includes(norm(o))));
    return idx >= 0 ? idx : 0;
  }
const [gameModeId, setGameModeId] = useState<string>('tug');
  const [view, setView] = useState<'home' | 'setup' | 'play'>('home');
  const [toolId, setToolId] = useState<string>('tug');
  const [vsWin, setVsWin] = useState(5);
  const [zombieSpeed, setZombieSpeed] = useState(4);
  const TOOLS = [...GAME_MODES.map((m) => ({ id: m.id as string, name: m.name as string, icon: m.icon as string, desc: m.desc as string, game: true })), { id: 'names', name: 'Gọi Tên Ngẫu Nhiên', icon: '🎡', desc: 'Vòng quay, đua vịt, đua bi, bắt vịt 3D, người lái đò, ống kính may mắn', game: false }, { id: 'timer', name: 'Đồng Hồ Đếm Ngược', icon: '⏰', desc: '10 kiểu đồng hồ lớp học: vòng tròn, bom hẹn giờ, đồng hồ cát…', game: false }, { id: 'mindmap', name: 'Sơ Đồ Tư Duy', icon: '🧠', desc: 'Gõ từ khóa để gọi nhánh mọc ra khi trình chiếu', game: false }, { id: 'gallery', name: 'Phòng Tranh 3D', icon: '🖼️', desc: 'Tham quan hành lang tranh 3D', game: false }, { id: 'video', name: 'Video Tương Tác', icon: '🎬', desc: 'Video dừng tại mốc để hiện câu hỏi', game: false }, { id: 'image', name: 'Ảnh Tương Tác', icon: '📍', desc: 'Bấm điểm chạm trên ảnh để trả lời', game: false }, { id: 'journey', name: 'Hành Trình Học Tập', icon: '🗺️', desc: 'Vượt từng ải trên bản đồ bằng bộ đề', game: false }, { id: 'custom', name: 'Game Tự Tạo', icon: '🧩', desc: 'Dán mã HTML để chạy game riêng', game: false }, { id: 'noise', name: 'Rồng Ngủ Quản Lý Lớp', icon: '🐉', desc: 'Rồng ngủ khi lớp yên tĩnh, thức khi ồn', game: false }, { id: 'ocean', name: 'Đại Dương Toán Học', icon: '🐠', desc: 'Bấm sinh vật biển đang bơi để mở câu hỏi và nhận sao', game: false }];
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
  const [tugScore, setTugScore] = useState<[number, number]>([0, 0]); const [tugStarted, setTugStarted] = useState(false); const [tugArrow, setTugArrow] = useState(-1); const [tugWin, setTugWin] = useState(5); const [tugTime, setTugTime] = useState(120); const [teamNames, setTeamNames] = useState<[string, string]>(['Đội Xanh', 'Đội Đỏ']);
  const [bag, setBag] = useState(6); const [starScore, setStarScore] = useState<[number, number]>([0, 0]); const [starLock, setStarLock] = useState<[boolean, boolean]>([false, false]);
  const [puzzleOpen, setPuzzleOpen] = useState<boolean[]>([]); const [puzzleTile, setPuzzleTile] = useState(-1);
  const [trainPlaced, setTrainPlaced] = useState<number[]>([]); const [trainMsg, setTrainMsg] = useState('');
  const [turnPhase, setTurnPhase] = useState<'roll' | 'answer'>('roll');
  const [flyPicked, setFlyPicked] = useState<string[]>([]); const [tiltRight, setTiltRight] = useState(0); const [tiltWrong, setTiltWrong] = useState(0); const [tiltFb, setTiltFb] = useState<'' | 'ok' | 'bad'>(''); const [mineBoom, setMineBoom] = useState(-1); const [mineSoldier, setMineSoldier] = useState(-1); const [puzzleWrong, setPuzzleWrong] = useState(-1); const [matchChecked, setMatchChecked] = useState(false); const [heroHp, setHeroHp] = useState(100); const [wheelDeg, setWheelDeg] = useState(0);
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
  const [catalogSearch, setCatalogSearch] = useState(''); const [catalogCat, setCatalogCat] = useState<'all' | 'quiz' | 'call' | 'tool'>('all'); const [catalogSort, setCatalogSort] = useState<'popular' | 'name' | 'new'>('popular');
  type GameQ = { content: string; options: string[]; correctIndex: number; explanation: string; meta: string };
  const [customSets, setCustomSets] = useState<{ id: string; name: string; questions: GameQ[] }[]>(() => { try { return JSON.parse(localStorage.getItem('game-question-sets') || '[]'); } catch { return []; } });
  const [selectedSetId, setSelectedSetId] = useState('bank'); const [setName, setSetName] = useState(''); const [manualQ, setManualQ] = useState({ content: '', a: '', b: '', c: '', d: '', correct: 'A', explanation: '' }); const [importText, setImportText] = useState('');
  const [rosters, setRosters] = useState<{ id: string; name: string; students: string[] }[]>(() => { try { return JSON.parse(localStorage.getItem('game-rosters') || '[]'); } catch { return []; } });
  const [selectedRosterId, setSelectedRosterId] = useState(''); const [className, setClassName] = useState(''); const [usedNames, setUsedNames] = useState<string[]>([]); const [eliminateWinners, setEliminateWinners] = useState(false);
  const [tugMode, setTugMode] = useState<'separate' | 'common'>('separate'); const [tugFreezeSec, setTugFreezeSec] = useState(3); const [tugQuestionSec, setTugQuestionSec] = useState(20); const [tugQuestionLeft, setTugQuestionLeft] = useState(20);
  const [wheelSpinning, setWheelSpinning] = useState(false); const [raceRunning, setRaceRunning] = useState(false); const [oceanIdx, setOceanIdx] = useState(-1); const [oceanStars, setOceanStars] = useState(0); const [oceanPicked, setOceanPicked] = useState<number | null>(null);
  const activeCustomSet = customSets.find((s) => s.id === selectedSetId);
  const rosterStudents = (rosters.find((r) => r.id === selectedRosterId)?.students ?? nameList.split(/[\n,;\t]+/).map((x) => x.trim()).filter(Boolean));
  function parseImportedQuestions(text: string): GameQ[] {
    return text.split(/\n+/).map((line) => line.trim()).filter(Boolean).map((line) => {
      const parts = line.split(/\s*(?:\||\t|;)\s*/).map((x) => x.trim()).filter(Boolean);
      if (parts.length < 3) return null;
      const content = parts[0]; const options = parts.slice(1, 5); const ansRaw = parts[5] ?? options[0]; const explanation = parts[6] ?? `Đáp án đúng: ${ansRaw}`;
      const letter = ansRaw.match(/^([A-D])(?:[.)\s:]|$)/i)?.[1]?.toUpperCase(); const correctIndex = letter ? 'ABCD'.indexOf(letter) : Math.max(0, options.findIndex((o) => o.toLowerCase() === ansRaw.toLowerCase()));
      return { content, options, correctIndex: Math.min(Math.max(correctIndex, 0), options.length - 1), explanation, meta: 'Bộ câu hỏi tự tạo' } as GameQ;
    }).filter((x): x is GameQ => !!x && x.options.length >= 2);
  }
  function saveCustomSets(next: { id: string; name: string; questions: GameQ[] }[]) { setCustomSets(next); localStorage.setItem('game-question-sets', JSON.stringify(next)); }
  function saveRosters(next: { id: string; name: string; students: string[] }[]) { setRosters(next); localStorage.setItem('game-rosters', JSON.stringify(next)); }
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
    setGameModeId(modeId); setLoading(true); setError(''); setGameDone(false); setGamePicked(null); setGameIdx(0); setGameScore(0); setGameStreak(0); setGameCorrect(0); setGameLives('lives' in mode ? mode.lives : 99); setGameTimeLeft(mode.seconds); setTugA(0); setTugB(0); setTugPull(0); setFreezeA(0); setFreezeB(0); setVsPush(0); setVsLock([false, false]); setVsScore([0, 0]); setMineRow(0); setMineHit([]); setZombiePos(0); setTurnPos([0, 0, 0, 0]); setTurnPlayer(0); setDice(0); setMatchSel(-1); setMatchDone([]); setMatchOrder([0, 1, 2, 3].sort(() => Math.random() - 0.5)); setFlashFlipped(false); setFlashKnown(0); setTiltSel(0); setPacedReveal(false); setTugTime(120); setTugScore([0, 0]); setTugStarted(false); setTugArrow(-1); setBag(6); setStarScore([0, 0]); setStarLock([false, false]); setPuzzleOpen([]); setPuzzleTile(-1); setTrainPlaced([]); setTrainMsg(''); setTurnPhase('roll'); setFlyPicked([]); setTiltRight(0); setTiltWrong(0); setTiltFb(''); setMineBoom(-1); setMineSoldier(-1); setPuzzleWrong(-1); setMatchChecked(false); setHeroHp(100); setCrossRow(-1); setCrossDone([]); setHeroPos([0, 4]); setHeroLetters(0); setHeroFight(-1);
    try {
      if (activeCustomSet?.questions.length) {
        const qs = [...activeCustomSet.questions].sort(() => Math.random() - 0.5).slice(0, modeId === 'tug' ? Math.min(12, activeCustomSet.questions.length) : Math.min(6, activeCustomSet.questions.length));
        setGameQs(qs); setTugQuestionLeft(tugQuestionSec); playSound('click'); return;
      }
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
    const q = tugMode === 'common' ? gameQs[gameIdx] : team === 0 ? gameQs[tugA] : gameQs[half + tugB];
    if (!q) return;
    if (team === 0 && freezeA > 0) return;
    if (team === 1 && freezeB > 0) return;
    const ok = i === q.correctIndex;
    if (ok) {
      playSound('correct');
      const pull = tugPull + (team === 0 ? -1 : 1);
      setTugPull(pull);
      setTugScore(team === 0 ? [tugScore[0] + 1, tugScore[1]] : [tugScore[0], tugScore[1] + 1]);
      setTugArrow(team); setTimeout(() => setTugArrow(-1), 900);
      setTugQuestionLeft(tugQuestionSec);
      if (Math.abs(pull) >= tugWin) { finishGame(100, tugMode === 'common' ? gameIdx + 1 : tugA + tugB + 1); return; }
      if (tugMode === 'common') {
        if (gameIdx + 1 >= gameQs.length) { finishGame(Math.abs(pull) * 100, gameIdx + 1); return; }
        setGameIdx(gameIdx + 1);
      } else {
        if (team === 0) setTugA(tugA + 1); else setTugB(tugB + 1);
        if (tugA + tugB + 1 >= gameQs.length) finishGame(Math.abs(pull) * 100, tugA + tugB + 1);
      }
    } else {
      playSound('wrong');
      if (team === 0) setFreezeA(tugFreezeSec); else setFreezeB(tugFreezeSec);
    }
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
    const zoneIdx = [gameQs[gameIdx].correctIndex, ...gameQs[gameIdx].options.map((_, x) => x).filter((x) => x !== gameQs[gameIdx].correctIndex).slice(0, 2)].indexOf(i);
    setMineSoldier(zoneIdx);
    if (i === gameQs[gameIdx].correctIndex) {
      playSound('correct');
      const row = mineRow + 1; setMineRow(row); setGameCorrect(gameCorrect + 1); setGameScore(gameScore + 17);
      setTimeout(() => { setMineSoldier(-1); if (gameIdx + 1 >= gameQs.length) finishGame(gameScore + 17, gameCorrect + 1); else setGameIdx(gameIdx + 1); }, 700);
    } else {
      playSound('wrong'); setMineBoom(zoneIdx);
      const lives = gameLives - 1; setGameLives(lives);
      setTimeout(() => { setMineBoom(-1); setMineSoldier(-1); if (lives <= 0 || gameIdx + 1 >= gameQs.length) finishGame(gameScore, gameCorrect); else setGameIdx(gameIdx + 1); }, 800);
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

  function answerTilt(i: number) {
    if (tiltFb || !gameQs[gameIdx]) return;
    const ok = i === gameQs[gameIdx].correctIndex;
    setTiltFb(ok ? 'ok' : 'bad');
    if (ok) { playSound('correct'); setTiltRight(tiltRight + 1); setGameScore(gameScore + Math.round(100 / gameQs.length)); setGameCorrect(gameCorrect + 1); } else { playSound('wrong'); setTiltWrong(tiltWrong + 1); }
    setTimeout(() => { setTiltFb(''); if (gameIdx + 1 >= gameQs.length) finishGame(gameScore + (ok ? Math.round(100 / gameQs.length) : 0), gameCorrect + (ok ? 1 : 0)); else setGameIdx(gameIdx + 1); }, 3000);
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
    if (gameModeId !== 'tug' || gameDone || !gameQs.length || !tugStarted) return;
    const t = setInterval(() => { setFreezeA((v) => Math.max(0, v - 1)); setFreezeB((v) => Math.max(0, v - 1)); setTugQuestionLeft((v) => { if (v <= 1) { if (tugMode === 'common') { setGameIdx((idx) => { if (idx + 1 >= gameQs.length) { setTimeout(() => finishGame(Math.abs(tugPull) * 10, idx + 1), 0); return idx; } return idx + 1; }); } return tugQuestionSec; } return v - 1; }); setTugTime((v) => { if (v <= 1) { setTimeout(() => finishGame(Math.abs(tugPull) * 10, tugMode === 'common' ? gameIdx : tugA + tugB), 0); return 0; } return v - 1; }); }, 1000);
    return () => clearInterval(t);
  }, [gameModeId, gameDone, tugStarted]);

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

  const Kid = ({ x, y, flip = 1, shirt, pants, hair, scarf }: { x: number; y: number; flip?: number; shirt: string; pants: string; hair: string; scarf?: string }) => <g className="art-bob" transform={`translate(${x} ${y}) scale(${flip} 1)`}>
    <ellipse cx="0" cy="58" rx="30" ry="7" fill="rgba(15,23,42,.16)" /><circle cx="0" cy="-54" r="23" fill="#ffd9b3" /><path d="M-23 -58 Q0 -86 23 -58 Q11 -69 -4 -67 Q-17 -65 -23 -58" fill={hair} />
    <rect x="-21" y="-34" width="44" height="50" rx="15" fill={shirt} />{scarf && <path d="M-18 -30 Q2 -20 22 -30 L18 -14 Q0 -22 -14 -14 Z" fill={scarf} />}
    <path d="M-8 13 L-26 50 M14 13 L30 44" stroke={pants} strokeWidth="13" strokeLinecap="round" /><path d="M17 -18 L54 -8 M15 2 L36 11" stroke="#ffd9b3" strokeWidth="10" strokeLinecap="round" />
    <circle cx="8" cy="-52" r="3" fill="#222" /><circle cx="15" cy="-43" r="4" fill="#fda4af" opacity=".8" /><path d="M4 -42 Q12 -36 20 -42" stroke="#b45309" strokeWidth="3" fill="none" strokeLinecap="round" />
  </g>;
  const TugArt = ({ pull = 0 }: { pull?: number }) => <svg className="tug-art" viewBox="0 0 640 360" role="img" aria-label="Sân kéo co hai đội học sinh">
    <rect width="640" height="360" rx="24" fill="#bae6fd" /><circle cx="566" cy="50" r="30" fill="#fde68a" /><g fill="#fff" opacity=".9"><ellipse cx="105" cy="52" rx="48" ry="16" /><ellipse cx="500" cy="86" rx="58" ry="18" /></g>
    <rect y="92" width="640" height="52" fill="#fda4af" opacity=".55" /><g fill="#fff"><circle cx="70" cy="118" r="8" /><circle cx="120" cy="118" r="8" /><circle cx="520" cy="118" r="8" /><circle cx="570" cy="118" r="8" /></g>
    <rect y="248" width="640" height="112" fill="#86efac" /><path d="M35 306 L605 232" stroke="#fff" strokeWidth="7" strokeLinecap="round" /><path d="M320 128 V312" stroke="#16a34a" strokeWidth="6" strokeDasharray="12 10" />
    <g className="art-confetti"><circle cx="92" cy="78" r="6" fill="#ef4444" /><rect x="250" y="58" width="10" height="6" fill="#3b82f6" /><circle cx="392" cy="72" r="6" fill="#f59e0b" /><rect x="470" y="48" width="10" height="6" fill="#22c55e" /></g>
    <rect x="42" y="150" width="112" height="34" rx="17" fill="#2563eb" /><text x="98" y="173" textAnchor="middle" fontSize="17" fontWeight="900" fill="#fff">ĐỘI XANH</text>
    <rect x="486" y="150" width="112" height="34" rx="17" fill="#dc2626" /><text x="542" y="173" textAnchor="middle" fontSize="17" fontWeight="900" fill="#fff">ĐỘI ĐỎ</text>
    <path d="M88 214 h42 M78 236 h54 M510 214 h42 M498 236 h54" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".8" />
    <path d={`M150 186 Q${320 + pull * 10} 164 490 186`} stroke="#92400e" strokeWidth="9" fill="none" strokeLinecap="round" /><path d={`M${320 + pull * 10} 172 l-16 30 l20 -7 l11 18 l9 -28 z`} fill="#ec4899" />
    <Kid x={112} y={212} flip={-1} shirt="#14b8a6" pants="#1d4ed8" hair="#3f2a1d" scarf="#2563eb" /><Kid x={182} y={196} flip={-1} shirt="#f97316" pants="#7c3aed" hair="#111827" scarf="#2563eb" /><Kid x={250} y={184} flip={-1} shirt="#facc15" pants="#dc2626" hair="#5b3418" scarf="#2563eb" />
    <Kid x={390} y={184} shirt="#38bdf8" pants="#16a34a" hair="#3f2a1d" scarf="#dc2626" /><Kid x={458} y={196} shirt="#a855f7" pants="#f97316" hair="#111827" scarf="#dc2626" /><Kid x={528} y={212} shirt="#22c55e" pants="#2563eb" hair="#5b3418" scarf="#dc2626" />
    <text x="320" y="44" textAnchor="middle" fontSize="34" fontWeight="900" fill="#dc2626">KÉO CO KIẾN THỨC</text>
  </svg>;
  const GameArt = ({ id }: { id: string }) => {
    if (id === 'tug') return <TugArt />;
    const base = (bg: string, ground: string, title: string, children: React.ReactNode) => <svg className="game-art" viewBox="0 0 640 360" role="img" aria-label={title}><rect width="640" height="360" rx="24" fill={bg} /><rect y="262" width="640" height="98" fill={ground} /><text x="320" y="46" textAnchor="middle" fontSize="30" fontWeight="900" fill="#111827">{title}</text>{children}</svg>;
    if (id === 'ocean' || id === 'treasure') return base('#7dd3fc', '#fde68a', 'ĐẠI DƯƠNG TOÁN HỌC', <><path d="M0 210 Q80 180 160 210 T320 210 T480 210 T640 210 V360 H0Z" fill="#0284c7" opacity=".75" /><g className="art-bob"><ellipse cx="190" cy="190" rx="54" ry="28" fill="#fb923c" /><path d="M240 190 l42 -24 v48z" fill="#f97316" /><circle cx="168" cy="184" r="5" fill="#111" /></g><g className="art-bob"><circle cx="430" cy="170" r="34" fill="#c084fc" /><path d="M405 200 q-12 30 8 42 M430 204 q0 34 18 42 M455 200 q14 28 34 34" stroke="#a855f7" strokeWidth="10" fill="none" strokeLinecap="round" /></g><Kid x={320} y={250} shirt="#facc15" pants="#2563eb" hair="#3f2a1d" /><text x="320" y="322" textAnchor="middle" fontSize="34">⭐ ⭐ ⭐</text></>);
    if (id === 'names') return base('#fef3c7', '#fde68a', 'VÒNG QUAY GỌI TÊN', <><g className="art-spin-slow"><circle cx="320" cy="185" r="96" fill="#fff" stroke="#f59e0b" strokeWidth="12" /><path d="M320 89 V281 M224 185 H416 M252 117 L388 253 M388 117 L252 253" stroke="#f59e0b" strokeWidth="8" /><circle cx="320" cy="185" r="28" fill="#ef4444" /></g><Kid x={150} y={245} shirt="#22c55e" pants="#1d4ed8" hair="#111827" /><Kid x={490} y={245} flip={-1} shirt="#ec4899" pants="#7c3aed" hair="#5b3418" /></>);
    if (id === 'zombie' || id === 'mines') return base('#14532d', '#fef3c7', id === 'zombie' ? 'CHẶN ZOMBIE' : 'DÒ MÌN', <><rect x="270" y="150" width="100" height="110" rx="16" fill="#facc15" /><path d="M270 185 H370 M270 220 H370" stroke="#92400e" strokeWidth="8" /><Kid x={180} y={240} shirt="#38bdf8" pants="#1d4ed8" hair="#111827" /><g className="art-bob"><circle cx="470" cy="205" r="34" fill="#86efac" /><rect x="440" y="235" width="60" height="58" rx="14" fill="#365314" /><circle cx="458" cy="200" r="4" fill="#111" /><circle cx="482" cy="200" r="4" fill="#111" /></g></>);
    if (id === 'fruit') return base('#dcfce7', '#fef9c3', 'CHÉM TRÁI CÂY', <><g className="art-bob"><circle cx="210" cy="185" r="48" fill="#ef4444" /><path d="M210 137 q18 -28 42 -22 q-8 26 -42 22" fill="#22c55e" /></g><g className="art-bob"><circle cx="430" cy="190" r="54" fill="#22c55e" /><path d="M390 160 q40 28 80 0 M390 220 q40 -28 80 0" stroke="#14532d" strokeWidth="7" fill="none" /></g><Kid x={320} y={252} shirt="#f97316" pants="#2563eb" hair="#3f2a1d" /></>);
    if (id === 'train' || id === 'turn') return base('#e0f2fe', '#dcfce7', id === 'train' ? 'ĐOÀN TÀU TRI THỨC' : 'ĐƯỜNG ĐUA LỚP HỌC', <><path d="M40 286 H600 M40 316 H600" stroke="#92400e" strokeWidth="8" /><rect x="130" y="190" width="150" height="76" rx="18" fill="#ef4444" /><rect x="300" y="205" width="120" height="62" rx="16" fill="#3b82f6" /><circle cx="180" cy="282" r="22" fill="#111827" /><circle cx="250" cy="282" r="22" fill="#111827" /><circle cx="350" cy="282" r="20" fill="#111827" /><Kid x={520} y={240} flip={-1} shirt="#facc15" pants="#dc2626" hair="#111827" /></>);
    if (id === 'timer' || id === 'noise') return base('#ede9fe', '#fef3c7', id === 'timer' ? 'ĐỒNG HỒ THỬ THÁCH' : 'RỒNG NGỦ', <><circle cx="320" cy="190" r="86" fill="#fff" stroke="#7c3aed" strokeWidth="12" /><path d="M320 190 L320 132 M320 190 L372 214" stroke="#111827" strokeWidth="10" strokeLinecap="round" /><Kid x={150} y={250} shirt="#14b8a6" pants="#1d4ed8" hair="#3f2a1d" /><Kid x={490} y={250} flip={-1} shirt="#f97316" pants="#7c3aed" hair="#111827" /></>);
    return base('#e0f2fe', '#fef9c3', 'THỬ THÁCH TOÁN HỌC', <><path d="M320 92 l24 52 57 7 -42 39 11 56 -50 -29 -50 29 11 -56 -42 -39 57 -7z" fill="#facc15" stroke="#f59e0b" strokeWidth="6" /><Kid x={190} y={250} shirt="#22c55e" pants="#1d4ed8" hair="#111827" /><Kid x={450} y={250} flip={-1} shirt="#ec4899" pants="#7c3aed" hair="#5b3418" /><text x="320" y="322" textAnchor="middle" fontSize="30" fontWeight="900" fill="#dc2626">A · B · C · D</text></>);
  };
  function spinWheel() {
    const pool = rosterStudents.filter((n) => !usedNames.includes(n));
    if (!pool.length) { setPickedName('Đã gọi hết danh sách'); return; }
    playSound('click'); setWheelSpinning(true); setWheelDeg(wheelDeg + 1080 + Math.floor(Math.random() * 360));
    setTimeout(() => { const pick = pool[Math.floor(Math.random() * pool.length)]; const second = pool.filter((n) => n !== pick)[Math.floor(Math.random() * Math.max(1, pool.length - 1))]; setPickedName(nameStyle === 'pair' && second ? `${pick} + ${second}` : pick); setUsedNames([...usedNames, pick]); setWheelSpinning(false); playSound('win'); }, 1200);
  }
  function startRace() { if (!rosterStudents.length) return; setRacePos(rosterStudents.map(() => 4)); setRaceRunning(true); setPickedName(''); playSound('click'); }
  useEffect(() => {
    if (!raceRunning) return;
    const t = setInterval(() => setRacePos((prev) => {
      const next = prev.map((p) => Math.min(100, p + 4 + Math.floor(Math.random() * 10)));
      const max = Math.max(...next);
      if (max >= 100) { setRaceRunning(false); const winner = rosterStudents[next.indexOf(max)]; if (winner) { setPickedName(winner); if (eliminateWinners) setUsedNames((u) => [...u, winner]); playSound('win'); } }
      return next;
    }), 260);
    return () => clearInterval(t);
  }, [raceRunning]);
  const toolCategory = (m: typeof TOOLS[number]) => m.game ? 'quiz' : ['names', 'timer', 'noise'].includes(m.id) ? 'call' : 'tool';
  const filteredTools = TOOLS.filter((m) => (catalogCat === 'all' || toolCategory(m) === catalogCat) && (`${m.name} ${m.desc}`.toLowerCase().includes(catalogSearch.trim().toLowerCase()))).sort((a, b) => catalogSort === 'name' ? a.name.localeCompare(b.name, 'vi') : catalogSort === 'new' ? TOOLS.indexOf(b) - TOOLS.indexOf(a) : (gameBest[b.id] ?? 0) - (gameBest[a.id] ?? 0) || TOOLS.indexOf(a) - TOOLS.indexOf(b));

  return (
    <div className="app-shell">
      <header className="topbar"><div className="brand"><strong>🎮 Trò chơi Toán học</strong><span>Toán Thầy Đôi - Love Math</span></div><a href="/">Về trang chính</a></header>
            {error && <p className="notice">{error}</p>}
      {loading && <p className="muted">Đang tải câu hỏi…</p>}
<main className="no-print">
          {access !== 'ok' && <section className="card"><h2>🎮 Trò chơi Toán học</h2>{access === 'loading' ? <p className="muted">Đang kiểm tra tài khoản…</p> : <><p>Trò chơi thuộc bản full tính năng. Bạn đăng nhập ở trang chính (tài khoản còn hạn dùng thử/full) rồi mở lại trang trò chơi nhé.</p><div className="filters"><a className="primary button-link" href="/">Về trang chính để đăng nhập / gia hạn</a></div></>}</section>}
          {access === 'ok' && view === 'home' && <>
            <section className="games-hero"><h2>🎮 Trò chơi & công cụ lớp học</h2><p>Chọn một trò chơi hoặc công cụ để bắt đầu. Câu hỏi lấy từ ngân hàng Toán hoặc bộ câu hỏi tự tạo, theo cấp, lớp, bài và mức độ.</p></section>
            <div className="catalog-tools"><input value={catalogSearch} onChange={(e) => setCatalogSearch(e.target.value)} placeholder="Tìm trò chơi…" /><div className="filters">{[['all', 'Tất cả'], ['quiz', 'Khảo bài'], ['call', 'Gọi tên / quản lý lớp'], ['tool', 'Công cụ lớp học']].map(([v, l]) => <button key={v} className={catalogCat === v ? 'primary' : ''} onClick={() => setCatalogCat(v as typeof catalogCat)}>{l}</button>)}</div><label>Sắp xếp<select value={catalogSort} onChange={(e) => setCatalogSort(e.target.value as typeof catalogSort)}><option value="popular">Phổ biến</option><option value="name">Tên A–Z</option><option value="new">Mới nhất</option></select></label></div>
            <div className="tool-grid">{filteredTools.map((m, i) => <article key={m.id} className="tool-card" style={{ background: ['linear-gradient(135deg,#e0f2fe,#fef9c3)', 'linear-gradient(135deg,#fce7f3,#e0e7ff)', 'linear-gradient(135deg,#dcfce7,#fef9c3)', 'linear-gradient(135deg,#ffedd5,#fce7f3)'][i % 4] }}><span className="tool-badge">{i % 5 === 0 ? 'NỔI BẬT' : i % 7 === 0 ? 'MỚI' : ''}</span><span className="tool-scene"><GameArt id={m.id} /></span><strong>{m.name}</strong><small>{m.desc}</small>{gameBest[m.id] ? <small>Kỷ lục: {gameBest[m.id]}</small> : null}<button className="primary" onClick={() => { setToolId(m.id); if (m.game) setGameModeId(m.id); setView('setup'); }}>Bắt đầu</button></article>)}</div>
            {!filteredTools.length && <p className="notice">Chưa có trò chơi khớp bộ lọc.</p>}
          </>}
          {access === 'ok' && view === 'setup' && <div className="setup-layout">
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
              <section className="card"><h3>Bộ câu hỏi</h3>
                <label>Chọn bộ câu hỏi<select value={selectedSetId} onChange={(e) => setSelectedSetId(e.target.value)}><option value="bank">Ngân hàng Toán Thầy Đôi</option>{customSets.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.questions.length} câu)</option>)}</select></label>
                <input value={setName} onChange={(e) => setSetName(e.target.value)} placeholder="Tên bộ câu hỏi mới" style={{ width: '100%' }} />
                <div className="mini-form"><input value={manualQ.content} onChange={(e) => setManualQ({ ...manualQ, content: e.target.value })} placeholder="Nội dung câu hỏi" /><input value={manualQ.a} onChange={(e) => setManualQ({ ...manualQ, a: e.target.value })} placeholder="Đáp án A" /><input value={manualQ.b} onChange={(e) => setManualQ({ ...manualQ, b: e.target.value })} placeholder="Đáp án B" /><input value={manualQ.c} onChange={(e) => setManualQ({ ...manualQ, c: e.target.value })} placeholder="Đáp án C" /><input value={manualQ.d} onChange={(e) => setManualQ({ ...manualQ, d: e.target.value })} placeholder="Đáp án D" /><label>Đáp án đúng<select value={manualQ.correct} onChange={(e) => setManualQ({ ...manualQ, correct: e.target.value })}><option>A</option><option>B</option><option>C</option><option>D</option></select></label><input value={manualQ.explanation} onChange={(e) => setManualQ({ ...manualQ, explanation: e.target.value })} placeholder="Lời giải ngắn" /></div>
                <textarea value={importText} onChange={(e) => setImportText(e.target.value)} placeholder="Nhập nhanh mỗi câu một dòng: Câu hỏi | A | B | C | D | A | Lời giải" rows={4} style={{ width: '100%' }} />
                <div className="filters"><button className="primary" onClick={() => { const imported = parseImportedQuestions(importText); const manual = manualQ.content.trim() ? [{ content: manualQ.content.trim(), options: [manualQ.a, manualQ.b, manualQ.c, manualQ.d].map((x) => x.trim()).filter(Boolean), correctIndex: 'ABCD'.indexOf(manualQ.correct), explanation: manualQ.explanation.trim() || `Đáp án đúng: ${manualQ.correct}`, meta: 'Bộ câu hỏi tự tạo' }] : []; const questions = [...manual, ...imported].filter((q) => q.options.length >= 2); if (!questions.length) { setError('Chưa có câu hợp lệ để lưu bộ câu hỏi.'); return; } const id = `set-${Date.now()}`; saveCustomSets([{ id, name: setName.trim() || `Bộ câu hỏi ${customSets.length + 1}`, questions }, ...customSets]); setSelectedSetId(id); setError(''); }}>Lưu bộ câu hỏi</button>{activeCustomSet && <button onClick={() => { saveCustomSets(customSets.filter((s) => s.id !== activeCustomSet.id)); setSelectedSetId('bank'); }}>Xóa bộ đã chọn</button>}</div>
                <p className="muted">Có thể dán nội dung từ prompt/AI theo định dạng trên; trò chơi sẽ dùng bộ đã chọn thay cho ngân hàng.</p>
              </section>
              <section className="card"><h3>Lớp học</h3>
                <label>Chọn lớp<select value={selectedRosterId} onChange={(e) => { setSelectedRosterId(e.target.value); const r = rosters.find((x) => x.id === e.target.value); if (r) setNameList(r.students.join('\n')); setUsedNames([]); }}><option value="">Danh sách đang nhập</option>{rosters.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.students.length} học sinh)</option>)}</select></label>
                <input value={className} onChange={(e) => setClassName(e.target.value)} placeholder="Tên lớp mới" style={{ width: '100%' }} />
                <textarea value={nameList} onChange={(e) => setNameList(e.target.value)} placeholder="Dán danh sách học sinh: mỗi tên một dòng, hoặc dán từ Excel/CSV" rows={4} style={{ width: '100%' }} />
                <div className="filters"><button className="primary" onClick={() => { const students = nameList.split(/[\n,;\t]+/).map((x) => x.trim()).filter(Boolean); if (!students.length) { setError('Chưa có học sinh để lưu lớp.'); return; } const id = `class-${Date.now()}`; saveRosters([{ id, name: className.trim() || `Lớp ${rosters.length + 1}`, students }, ...rosters]); setSelectedRosterId(id); setUsedNames([]); setError(''); }}>Lưu lớp</button>{selectedRosterId && <button onClick={() => { saveRosters(rosters.filter((r) => r.id !== selectedRosterId)); setSelectedRosterId(''); }}>Xóa lớp đã chọn</button>}</div>
                <p className="muted">Danh sách lớp dùng cho vòng quay gọi tên không lặp và đường đua học sinh.</p>
              </section>
              <section className="card"><h3>Hướng dẫn</h3><p className="muted">{selectedTool.desc}. Bản chạy thử gồm 6 câu, điểm tối đa 100.</p></section>
            </aside>
            <div className="setup-main">
              <section className="card stage-preview"><div className="stage-scene"><GameArt id={selectedTool.id} /></div><h2>{selectedTool.name}</h2><p className="muted">{selectedTool.desc}</p>
                {selectedTool.id === 'tug' && <div className="filters"><input value={teamNames[0]} onChange={(e) => setTeamNames([e.target.value, teamNames[1]])} /><input value={teamNames[1]} onChange={(e) => setTeamNames([teamNames[0], e.target.value])} /><label>Chế độ câu hỏi<select value={tugMode} onChange={(e) => setTugMode(e.target.value as typeof tugMode)}><option value="separate">Hai câu riêng</option><option value="common">Một câu chung</option></select></label><label>Số bước để thắng<select value={tugWin} onChange={(e) => setTugWin(Number(e.target.value))}><option value={3}>3 bước</option><option value={5}>5 bước</option><option value={8}>8 bước</option></select></label><label>Thời gian mỗi câu<select value={tugQuestionSec} onChange={(e) => { const v = Number(e.target.value); setTugQuestionSec(v); setTugQuestionLeft(v); }}><option value={10}>10 giây</option><option value={15}>15 giây</option><option value={20}>20 giây</option><option value={30}>30 giây</option></select></label><label>Đóng băng khi sai<select value={tugFreezeSec} onChange={(e) => setTugFreezeSec(Number(e.target.value))}><option value={2}>2 giây</option><option value={3}>3 giây</option><option value={5}>5 giây</option></select></label><label>Thời gian trận: 120 giây</label></div>}
                {selectedTool.id === 'versus' && <div className="filters"><label>Số bước để thắng<select value={vsWin} onChange={(e) => setVsWin(Number(e.target.value))}><option value={3}>3 bước</option><option value={5}>5 bước</option><option value={8}>8 bước</option></select></label><label>Đóng băng khi sai: 3 giây</label></div>}
                {selectedTool.id === 'zombie' && <div className="filters"><label>Tốc độ zombie<select value={zombieSpeed} onChange={(e) => setZombieSpeed(Number(e.target.value))}><option value={2}>Chậm</option><option value={4}>Vừa</option><option value={7}>Nhanh</option></select></label></div>}
                {selectedTool.game ? <div className="card"><h3>Bản Chạy Thử</h3><p className="muted">6 câu hỏi từ ngân hàng • Điểm tối đa 100 • Mỗi câu đúng khoảng 17 điểm</p><button className="primary" onClick={() => { setView('play'); void startGame(selectedTool.id); }}>▶️ Chạy thử</button></div> : <p className="muted">Công cụ lớp học — dùng ngay bên dưới.</p>}
              </section>
            </div>
          </div>}
          {access === 'ok' && view === 'play' && <div className="play-bar"><button onClick={() => setView('setup')}>⬅️ Thoát</button><strong>{selectedTool.icon} {selectedTool.name}</strong><span>Câu {Math.min(gameIdx + 1, Math.max(1, gameQs.length))}/{gameQs.length || 6} • Điểm: {gameScore} • ⏳ {gameModeId === 'tug' ? tugQuestionLeft : gameTimeLeft}s</span><button onClick={() => setSoundOn(!soundOn)}>{soundOn ? '🔊 Âm thanh' : '🔇 Âm thanh'}</button><button onClick={() => setView('setup')}>⚙️ Cài đặt</button><button onClick={() => document.documentElement.requestFullscreen?.()}>⛶ Toàn màn hình</button></div>}

          
          <div className="grid">
            {access === 'ok' && view === 'setup' && toolId === 'names' && <section className="card">
              <h3>🎡 Gọi tên ngẫu nhiên</h3>
              <div className="filters">{[['wheel', 'Vòng quay'], ['duck', 'Đua vịt'], ['marble', 'Đua bi'], ['catch', 'Bắt vịt 3D'], ['ferry', 'Người lái đò'], ['lens', 'Ống kính may mắn'], ['pair', 'Ghép cặp']].map(([v, l]) => <button key={v} className={nameStyle === v ? 'primary' : ''} onClick={() => setNameStyle(v)}>{l}</button>)}</div>
              <textarea value={nameList} onChange={(e) => setNameList(e.target.value)} placeholder="Nhập danh sách học sinh, mỗi tên một dòng" rows={4} style={{ width: '100%' }} />
              <div className="filters"><button className="primary" disabled={wheelSpinning} onClick={spinWheel}>{wheelSpinning ? 'Đang quay…' : 'Quay chọn học sinh'}</button><button onClick={() => { setUsedNames([]); setPickedName(''); setRacePos([]); }}>Đặt lại vòng quay</button><label><input type="checkbox" checked={eliminateWinners} onChange={(e) => setEliminateWinners(e.target.checked)} /> Loại người thắng ở vòng sau</label>{pickedName && <strong>🎉 {pickedName}</strong>}</div>
              <p className="muted">Đã gọi: {usedNames.length}/{rosterStudents.length} học sinh{usedNames.length ? ` • ${usedNames.join(', ')}` : ''}</p>
              {(nameStyle === 'duck' || nameStyle === 'marble') && <div><div className="filters"><button className="primary" disabled={raceRunning} onClick={startRace}>{raceRunning ? 'Đang đua…' : 'Bắt đầu đua'}</button></div>{rosterStudents.slice(0, 12).map((n, i) => <div key={i} className="turn-lane"><span>{nameStyle === 'duck' ? '🦆' : '🔵'} {n}</span><div className="race-track"><div className="race-fill" style={{ width: `${racePos[i] ?? 10}%` }} /><span className="race-icon" style={{ left: `${racePos[i] ?? 10}%` }}>{nameStyle === 'duck' ? '🦆' : '🔵'}</span></div></div>)}</div>}
              {nameStyle === 'wheel' && <div className="wheel-wrap"><div className={`name-wheel ${wheelSpinning ? 'spinning' : ''}`} style={{ transform: `rotate(${wheelDeg}deg)` }}>{rosterStudents.slice(0, 12).map((n, i) => <small key={i} style={{ transform: `rotate(${i * (360 / Math.max(1, Math.min(12, rosterStudents.length)))}deg) translateY(-88px)` }}>{n}</small>)}<button className="wheel-center" disabled={wheelSpinning} onPointerDown={() => setWheelDeg(wheelDeg + 360)} onClick={spinWheel}>🎯<br />QUAY</button></div><p className="muted">Giữ/bấm tâm vòng quay để chọn học sinh, không lặp lại người đã gọi.</p></div>}
              {nameStyle === 'catch' && <div style={{ fontSize: 44 }}>🦆 🦆 🦆</div>}
              {nameStyle === 'ferry' && <div style={{ fontSize: 44 }}>🛶 🌊</div>}
              {nameStyle === 'lens' && <div style={{ fontSize: 44 }}>🔍 ✨</div>}
            </section>}
            {access === 'ok' && view === 'setup' && toolId === 'timer' && <section className="card">
              <h3>⏱️ Đồng hồ đếm ngược lớp học</h3>
              <div className="filters">{[['⏰', 'Vòng tròn'], ['🔢', 'Số lật'], ['💡', 'Đèn LED'], ['⏰', 'Báo thức'], ['💣', 'Bom hẹn giờ'], ['⏳', 'Đồng hồ cát'], ['🕯️', 'Ngọn nến'], ['🏎️', 'Đường đua'], ['🍕', 'Pizza'], ['🚀', 'Tên lửa']].map(([ic, l]) => <button key={l} className={timerStyle === ic ? 'primary' : ''} onClick={() => setTimerStyle(ic)}>{ic} {l}</button>)}</div>
              <p className="big">{timerStyle} {String(Math.floor(classTimer / 60)).padStart(2, '0')}:{String(classTimer % 60).padStart(2, '0')}</p>
              <div className="filters">{[30, 60, 120, 180, 300, 600, 900].map((sec) => <button key={sec} onClick={() => { setClassTimer(sec); setTimerRunning(true); }}>{sec < 60 ? `${sec}s` : `${sec / 60}′`}</button>)}<button onClick={() => setClassTimer(classTimer + 30)}>+30 giây</button><button onClick={() => setClassTimer(classTimer + 60)}>+1 phút</button><input value={timerCustom} onChange={(e) => setTimerCustom(e.target.value)} placeholder="5, 1:30 hoặc 90s" /><button onClick={() => { const v = timerCustom.trim(); const sec = v.includes(':') ? Number(v.split(':')[0]) * 60 + Number(v.split(':')[1]) : v.endsWith('s') ? Number(v.slice(0, -1)) : Number(v) * 60; if (sec > 0) { setClassTimer(sec); setTimerRunning(true); } }}>Đặt giờ</button><button onClick={() => setTimerRunning(!timerRunning)}>{timerRunning ? 'Tạm dừng' : 'Bắt đầu'}</button><button onClick={() => { setClassTimer(0); setTimerRunning(false); }}>Đặt lại</button></div>
            </section>}
          </div>
          
          <div className="grid">
            {access === 'ok' && view === 'setup' && toolId === 'mindmap' && <section className="card"><h3>🧠 Sơ đồ tư duy</h3><div className="filters"><input value={mindCenter} onChange={(e) => setMindCenter(e.target.value)} placeholder="Chủ đề trung tâm" /><input value={mindInput} onChange={(e) => setMindInput(e.target.value)} placeholder="Ý nhánh" /><button className="primary" onClick={() => { if (mindInput.trim()) { setMindBranches([...mindBranches, mindInput.trim()]); setMindInput(''); } }}>Thêm nhánh</button></div><div className="mindmap"><strong>{mindCenter}</strong>{mindBranches.map((b, i) => <span key={i} className="mind-branch">{b}</span>)}</div></section>}
            {access === 'ok' && view === 'setup' && toolId === 'gallery' && <section className="card"><h3>🖼️ Phòng tranh 3D</h3><div className="gallery3d" style={{ transform: `perspective(600px) rotateY(${galleryAngle}deg)` }}><span>🖼️</span><span>📐</span><span>🔺</span><span>⭕</span></div><div className="filters"><button onClick={() => setGalleryAngle(galleryAngle - 30)}>⬅️ Quay trái</button><button onClick={() => setGalleryAngle(galleryAngle + 30)}>Quay phải ➡️</button></div></section>}
            {access === 'ok' && view === 'setup' && toolId === 'video' && <section className="card"><h3>🎬 Video tương tác</h3><input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="Dán link YouTube" style={{ width: '100%' }} /><input value={videoQ} onChange={(e) => setVideoQ(e.target.value)} placeholder="Câu hỏi dừng video" style={{ width: '100%' }} />{videoUrl.includes('youtube') || videoUrl.includes('youtu.be') ? <iframe title="Video tương tác" src={`https://www.youtube.com/embed/${(videoUrl.match(/(?:v=|youtu\.be\/)([\w-]{6,})/) ?? [])[1] ?? ''}`} style={{ width: '100%', height: 220, border: 0 }} allowFullScreen /> : null}{videoQ && <p className="notice">❓ {videoQ}</p>}</section>}
            {access === 'ok' && view === 'setup' && toolId === 'image' && <section className="card"><h3>🖼️ Ảnh tương tác</h3><input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="Link ảnh" style={{ width: '100%' }} /><input value={imageQ} onChange={(e) => setImageQ(e.target.value)} placeholder="Câu hỏi tại điểm chạm" style={{ width: '100%' }} />{imageUrl && <div className="image-hotspot" onClick={() => setImageShowQ(true)}><img src={imageUrl} alt="Ảnh tương tác" /><span>📍</span></div>}{imageShowQ && imageQ && <p className="notice">❓ {imageQ}</p>}</section>}
            {access === 'ok' && view === 'setup' && toolId === 'noise' && <section className="card"><h3>🐉 Rồng ngủ quản lý lớp</h3><p style={{ fontSize: 54 }}>{noise > 60 ? '🐲 Rồng thức giấc!' : '🐉 Rồng đang ngủ…'}</p><input type="range" min={0} max={100} value={noise} onChange={(e) => setNoise(Number(e.target.value))} style={{ width: '100%' }} /><p className="muted">Kéo thanh mức ồn của lớp: trên 60 rồng thức giấc.</p></section>}
            {access === 'ok' && view === 'setup' && toolId === 'crossword' && <section className="card"><h3>🔎 Ô chữ tìm từ khóa</h3><div className="wordfind">{'TOANXYZHOCABCDEF'.split('').map((ch, i) => <button key={i} className={wordFound.includes(i) ? 'primary' : ''} onClick={() => setWordFound(wordFound.includes(i) ? wordFound.filter((x) => x !== i) : [...wordFound, i])}>{ch}</button>)}</div><p className="muted">Tìm và bấm các chữ của từ “TOAN HOC”.</p></section>}
            {access === 'ok' && view === 'setup' && toolId === 'custom' && <section className="card"><h3>🧩 Game tự tạo</h3><textarea value={customHtml} onChange={(e) => setCustomHtml(e.target.value)} placeholder="Dán mã HTML của game" rows={4} style={{ width: '100%' }} /><button className="primary" onClick={() => setCustomRun(true)}>Chạy game</button>{customRun && customHtml && <iframe title="Game tự tạo" sandbox="allow-scripts" srcDoc={customHtml} style={{ width: '100%', height: 260, border: '1px solid #ddd' }} />}</section>}
            {access === 'ok' && view === 'setup' && toolId === 'journey' && <section className="card"><h3>🗺️ Hành trình học tập</h3><div className="journey">{['Chặng 1', 'Chặng 2', 'Chặng 3', 'Chặng 4', 'Đích'].map((st, i) => <span key={st} className={i <= Math.floor(gameCorrect / 3) ? 'journey-done' : ''}>{i <= Math.floor(gameCorrect / 3) ? '✅' : '⭐'} {st}</span>)}</div><p className="muted">Trả lời đúng trong các trò chơi để tiến chặng.</p></section>}
            {access === 'ok' && view === 'setup' && toolId === 'ocean' && <section className="card ocean-card"><h3>🐠 Đại Dương Toán Học</h3><p className="muted">Bấm sinh vật biển đang bơi để mở câu hỏi. Trả lời đúng nhận sao. Sao hiện có: <strong>{oceanStars}</strong></p><div className="filters"><button className="primary" onClick={() => { setOceanIdx(-1); setOceanPicked(null); void startGame('paced'); }}>Tải câu hỏi đại dương</button></div><div className="ocean-scene">{['🐠', '🐙', '🦀', '🐢', '🦈', '🐬'].map((c, i) => <button key={i} className="ocean-creature" style={{ top: `${12 + (i % 3) * 28}%`, animationDelay: `${i * 0.7}s` }} disabled={!gameQs.length} onClick={() => { setOceanIdx(i % gameQs.length); setOceanPicked(null); playSound('click'); }}>{c}</button>)}<span className="ocean-bubble b1">🫧</span><span className="ocean-bubble b2">🫧</span><span className="ocean-sand">🐚 ⭐ 🐚</span></div>{oceanIdx >= 0 && gameQs[oceanIdx] && <div className="ocean-qbox"><MathText text={gameQs[oceanIdx].content} /><div className="modal-answers">{gameQs[oceanIdx].options.map((op, i) => <button key={i} disabled={oceanPicked !== null} className={oceanPicked !== null && i === gameQs[oceanIdx].correctIndex ? 'correct' : oceanPicked === i ? 'wrong' : ''} onClick={() => { setOceanPicked(i); if (i === gameQs[oceanIdx].correctIndex) { playSound('correct'); setOceanStars(oceanStars + 1); } else playSound('wrong'); }}>{String.fromCharCode(65 + i)}. <MathText text={op} /></button>)}</div>{oceanPicked !== null && <p>{oceanPicked === gameQs[oceanIdx].correctIndex ? '⭐ Nhận được 1 sao!' : 'Chưa đúng, thử sinh vật khác nhé.'} <MathText text={gameQs[oceanIdx].explanation} /></p>}</div>}</section>}
          </div>

          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'abc' && gameQs[gameIdx] && <section className="abc-screen"><div className="abc-phone">
            <div className="abc-top"><span>Câu {gameIdx + 1}/{gameQs.length}</span><span>🔊</span></div>
            <div className="abc-question"><MathText text={gameQs[gameIdx].content} /></div>
            <div className="abc-answers">{gameQs[gameIdx].options.map((op, i) => <button key={i} disabled={gamePicked !== null} className={gamePicked !== null && i === gameQs[gameIdx].correctIndex ? 'correct' : ''} onClick={() => answerGame(i)}><span className="abc-pose">{['💪', '🙋', '🤸', '🧍'][i % 4]}</span><span><MathText text={op} /><small>{['Gồng tay trái', 'Giơ tay trái', 'Dang ngang (chữ T)', 'Đứng thẳng'][i % 4]}</small></span></button>)}</div>
            <p className="abc-hint">Làm đúng động tác và giữ 1,5 giây — hoặc bấm chọn đáp án</p>
            {gamePicked !== null && <p>{gamePicked === gameQs[gameIdx].correctIndex ? '🎉 Đúng rồi!' : '😢 Chưa đúng.'} <MathText text={gameQs[gameIdx].explanation} /></p>}
          </div></section>}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'paper' && gameQs[gameIdx] && <section className="card paced-present">
            <p><strong>🃏 Chế Độ Giấy</strong> • Câu {gameIdx + 1}/{gameQs.length} • Học sinh giơ thẻ giấy A/B/C/D</p>
            <div className="paced-question"><MathText text={gameQs[gameIdx].content} /></div>
            <div className="grid">{gameQs[gameIdx].options.map((op, i) => <div key={i} className={`paced-option ${paperReveal && i === gameQs[gameIdx].correctIndex ? 'correct' : ''}`}><span style={{ fontSize: 40, fontWeight: 900 }}>{String.fromCharCode(65 + i)}</span><br /><MathText text={op} /><br /><button onClick={() => setPaperVotes(paperVotes.map((v, vi) => vi === i ? v + 1 : v))}>+1 thẻ</button> <strong>{paperVotes[i]}</strong></div>)}</div>
            {paperReveal && <p><MathText text={gameQs[gameIdx].explanation} /></p>}
            <div className="filters">{!paperReveal ? <button className="primary" onClick={() => { setPaperReveal(true); playSound('correct'); }}>Chốt đáp án</button> : <button className="primary" onClick={() => { setPaperReveal(false); setPaperVotes([0, 0, 0, 0]); nextGameQuestion(); }}>Câu tiếp theo</button>}<button onClick={() => window.print()}>In thẻ A/B/C/D</button></div><div className="paper-cards">{Array.from({ length: 20 }).map((_, i) => <span key={i} className="paper-card"><i>A</i><b>{i + 1}</b><i>B</i><i>C</i><i>D</i></span>)}</div>
          </section>}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'tug' && (() => { const half = Math.ceil(gameQs.length / 2); const qa = tugMode === 'common' ? gameQs[gameIdx] : gameQs[tugA]; const qb = tugMode === 'common' ? gameQs[gameIdx] : gameQs[half + tugB]; const marker = 50 + tugPull * (36 / Math.max(1, tugWin)); const teamPanel = (team: 0 | 1, q: typeof qa, freeze: number) => <section className={`tug2-panel ${team === 0 ? 'blue' : 'red'}`}>
              <div className="tug2-question">{q ? <MathText text={q.content} /> : 'Hết câu hỏi'}</div>
              <div className="tug2-answers">{q?.options.map((op, i) => <button key={i} disabled={freeze > 0 || !tugStarted} onClick={() => answerTug(team, i)}><span className="tug2-badge">{String.fromCharCode(65 + i)}</span><MathText text={op} /></button>)}</div>
              {freeze > 0 && <div className="tug2-freeze"><strong>Đóng Băng!</strong><span>{freeze}</span><small>Phạt trả lời sai</small></div>}
            </section>; return <section className="tug2-screen">
            <div className="tug2-top"><span className="tug2-title">Kéo Co Kiến Thức - Bản Chạy Thử</span><span className="tug2-pill blue"><i />{teamNames[0]} <b>{tugScore[0]}</b></span><span className="tug2-clock">⏰ {Math.floor(tugTime / 60)}:{String(tugTime % 60).padStart(2, '0')}</span><span className="tug2-pill red"><b>{tugScore[1]}</b> {teamNames[1]}<i /></span></div>
            <div className="tug2-arena">
              {teamPanel(0, qa, freezeA)}
              <div className="tug2-center">
                <TugArt pull={tugPull} />
                <span className="tug2-flag blue-flag">🚩</span><span className="tug2-flag red-flag">🚩</span><span className="tug2-river">🌊 🌊 🌊</span>
                <div className="tug2-line" />
                <div className="tug2-group" style={{ left: `${marker}%` }}>
                  <span className="tug2-kids blue-kids">🧒🧒🧒</span>
                  <span className="tug2-rope" />
                  <span className="tug2-bow">🎀</span>
                  <span className="tug2-kids red-kids">🧒🧒🧒</span>
                </div>
                {tugArrow === 0 && <div className="tug2-arrow left">⬅️</div>}
                {tugArrow === 1 && <div className="tug2-arrow right">➡️</div>}
              </div>
              {teamPanel(1, qb, freezeB)}
            </div>
            {!tugStarted && <div className="tug2-overlay"><div className="tug2-howto"><h3>Cách chơi</h3><ul><li>⏱️ 120 giây</li><li>🏆 Hơn {tugWin} bước thắng ngay</li><li>❓ {tugMode === 'common' ? 'Hai đội cùng một câu hỏi' : 'Mỗi đội 6 câu riêng'}</li><li>⏳ {tugQuestionSec} giây mỗi câu</li><li>❄️ Sai bị đóng băng {tugFreezeSec} giây</li></ul><div className="filters"><input value={teamNames[0]} onChange={(e) => setTeamNames([e.target.value, teamNames[1]])} /><input value={teamNames[1]} onChange={(e) => setTeamNames([teamNames[0], e.target.value])} /></div><button className="primary" onClick={() => setTugStarted(true)}>Bắt đầu</button></div></div>}
          </section>; })()}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'versus' && gameQs[gameIdx] && <section className="card">
            <p><strong>⚔️ Game Đối Kháng</strong> • Câu {gameIdx + 1}/{gameQs.length} • Người chơi 1: {vsScore[0]} • Người chơi 2: {vsScore[1]}</p>
            <div className="vs-steps">{Array.from({ length: vsWin * 2 + 1 }).map((_, i) => <span key={i} className={i === vsWin + vsPush ? "vs-marker" : ""}>{i === vsWin + vsPush ? "⚔️" : "·"}</span>)}</div><p className="muted">Đẩy đối thủ đủ {vsWin} bước để thắng</p>
            <MathText text={gameQs[gameIdx].content} />
            <div className="grid">
              <section className="card"><h3>Người chơi 1 {vsLock[0] ? '🔒 Bị khóa câu này' : ''}</h3><div className="filters">{gameQs[gameIdx].options.map((op, i) => <button key={i} disabled={vsLock[0]} onClick={() => answerVersus(0, i)}>{String.fromCharCode(65 + i)}. <MathText text={op} /></button>)}</div></section>
              <section className="card"><h3>Người chơi 2 {vsLock[1] ? '🔒 Bị khóa câu này' : ''}</h3><div className="filters">{gameQs[gameIdx].options.map((op, i) => <button key={i} disabled={vsLock[1]} onClick={() => answerVersus(1, i)}>{String.fromCharCode(65 + i)}. <MathText text={op} /></button>)}</div></section>
            </div>
          </section>}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'mines' && gameQs[gameIdx] && <section className="mines-screen">
            <div className="mines-top"><span className="mines-pill gold">ĐIỂM {gameScore}</span><span className="mines-lives">{[0, 1, 2].map((i) => <i key={i} className={i < gameLives ? 'on' : ''} />)}</span><span className="mines-pill">CÂU {gameIdx + 1}/{gameQs.length}</span></div>
            <div className="mines-cols">
              <div className="mines-qpanel"><small>CÂU HỎI</small><div className="mines-question"><MathText text={gameQs[gameIdx].content} /></div><div className="mines-soldier">🪖</div></div>
              <div className="mines-field">{(() => { const q = gameQs[gameIdx]; const distractors = q.options.map((op, i) => i).filter((i) => i !== q.correctIndex).slice(0, 2); const zones = [q.correctIndex, ...distractors].sort((a, b) => ((a * 7 + gameIdx * 3) % 5) - ((b * 7 + gameIdx * 3) % 5)); return zones.map((oi, zi) => <button key={zi} className={`mines-strip ${mineBoom === zi ? 'boom' : ''}`} onClick={() => answerMine(oi)}><span className="mines-badge">{['A', 'B', 'C'][zi]}</span><MathText text={q.options[oi] ?? ''} />{mineBoom === zi && <span className="mines-explosion">💥</span>}{mineSoldier === zi && <span className="mines-walker">🪖</span>}</button>); })()}</div>
            </div>
          </section>}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'zombie' && gameQs[gameIdx] && <section className="zombie-screen">
            <div className="zombie-top"><span className="zombie-pill">⭐ {gameScore}</span><span className="zombie-pill">Câu {gameIdx + 1}/{gameQs.length}</span></div>
            <div className="zombie-qcard"><MathText text={gameQs[gameIdx].content} /></div>
            <div className="zombie-field">
              <div className="zombie-fence">🚧</div>
              {gameQs[gameIdx].options.map((op, i) => <button key={i} className="zombie-lane" style={{ top: `${8 + i * 23}%`, left: `${88 - zombiePos * 0.72}%` }} disabled={gamePicked !== null} onClick={() => answerZombie(i)}><span className="zombie-flag">{String.fromCharCode(65 + i)}</span>🧟</button>)}
            </div>
            {gamePicked !== null && <p>{gamePicked === gameQs[gameIdx].correctIndex ? '🎯 Bắn trúng!' : '😢 Bắn trượt.'} <MathText text={gameQs[gameIdx].explanation} /></p>}
          </section>}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'turn' && gameQs[gameIdx] && <section className="turn-screen">
            <div className="turn-map">{turnPos.map((pos, pi) => <div key={pi} className="turn-lane"><span>{['🔴', '🔵', '🟢', '🟡'][pi]} P{pi + 1}</span><div className="turn-path"><div className="turn-token" style={{ left: `${(pos / 19) * 94 + 2}%` }}>{['🔴', '🔵', '🟢', '🟡'][pi]}</div>{[4, 9, 14, 19].map((o) => <span key={o} className="turn-obstacle" style={{ left: `${(o / 19) * 94 + 2}%` }}>🚧</span>)}</div><span>{pos}/19</span></div>)}</div>
            <aside className="turn-panel"><h3>Game Theo Lượt</h3>{[0, 1, 2, 3].map((pi) => <p key={pi}>{['🔴', '🔵', '🟢', '🟡'][pi]} Người chơi {pi + 1} {turnPlayer === pi && <span className="turn-badge">Đến lượt</span>}</p>)}<div className="turn-dice">{dice ? ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][dice - 1] : '🎲'}</div><button className="primary turn-roll" disabled={turnPhase !== 'roll'} onClick={rollTurn}>TUNG XÚC XẮC</button></aside>
            {turnPhase === 'answer' && <div className="game-modal"><div className="game-modal-card"><h3>⚠️ Chướng ngại vật!</h3><MathText text={gameQs[gameIdx].content} /><div className="modal-answers">{gameQs[gameIdx].options.map((op, i) => <button key={i} disabled={gamePicked !== null} className={gamePicked !== null && i === gameQs[gameIdx].correctIndex ? 'correct' : gamePicked === i ? 'wrong' : ''} onClick={() => answerTurn(i)}>{String.fromCharCode(65 + i)}. <MathText text={op} /></button>)}</div></div></div>}
          </section>}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'match' && <section className="match-screen">
            <div className="match-top"><span className="flying-pill">Câu 1/1</span><span>Điểm: {gameScore}</span></div>
            <div className="match-cols">
              <div>{gameQs.slice(0, 4).map((q, i) => <button key={i} className={`match-card ${matchSel === i ? 'sel' : ''} ${matchChecked ? (matchDone.includes(i) ? 'ok' : 'bad') : ''}`} onClick={() => setMatchSel(i)}><MathText text={q.content} /></button>)}</div>
              <div className="match-lines">{matchDone.map((d) => <span key={d}>〰️</span>)}</div>
              <div>{matchOrder.map((qi) => <button key={qi} className={`match-card ${matchChecked ? (matchDone.includes(qi) ? 'ok' : 'bad') : ''}`} onClick={() => answerMatch(qi)}><MathText text={gameQs[qi]?.options[gameQs[qi].correctIndex] ?? ''} /></button>)}</div>
            </div>
            <div className="filters"><button className="primary" disabled={matchDone.length < 4} onClick={() => { setMatchChecked(true); finishGame(matchDone.length * 25, matchDone.length); }}>Kiểm tra</button></div>
          </section>}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'flashcards' && gameQs[gameIdx] && <section className="flash-screen">
            <div className="flash-stage"><span className="flash-pile">Chưa thuộc<br />{gameIdx - flashKnown}</span>
            <div className={`flash-big ${flashFlipped ? 'flipped' : ''}`} onClick={() => setFlashFlipped(!flashFlipped)}>{flashFlipped ? <><p><MathText text={gameQs[gameIdx].options[gameQs[gameIdx].correctIndex] ?? ''} /></p><MathText text={gameQs[gameIdx].explanation} /></> : <><MathText text={gameQs[gameIdx].content} /><small>Bấm để lật thẻ</small></>}</div>
            <span className="flash-pile">Đã thuộc<br />{flashKnown}</span></div>
            {flashFlipped && <div className="filters"><button className="flash-no" onClick={() => answerFlash(false)}>Chưa chắc</button><button className="flash-yes" onClick={() => answerFlash(true)}>Đã hiểu</button></div>}
          </section>}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'paced' && gameQs[gameIdx] && <section className="paced-screen">
            <div className="paced-card"><small>Câu {gameIdx + 1}/{gameQs.length}</small><div className="paced-q"><MathText text={gameQs[gameIdx].content} /></div>
            <div className="paced-answers">{gameQs[gameIdx].options.map((op, i) => <div key={i} className={pacedReveal && i === gameQs[gameIdx].correctIndex ? 'correct' : ''}><MathText text={op} /></div>)}</div>
            {pacedReveal && <p><MathText text={gameQs[gameIdx].explanation} /></p>}</div>
            <div className="paced-controls"><button onClick={() => { if (gameIdx > 0) { setGameIdx(gameIdx - 1); setPacedReveal(false); } }}>⬅️</button>{!pacedReveal ? <button className="paced-reveal" onClick={() => { setPacedReveal(true); playSound('correct'); }}>HIỆN ĐÁP ÁN</button> : <button className="paced-reveal" onClick={() => { setPacedReveal(false); nextGameQuestion(); }}>CÂU TIẾP THEO</button>}<button onClick={() => document.documentElement.requestFullscreen?.()}>⛶</button></div>
          </section>}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'tilt' && gameQs[gameIdx] && (() => { const q = gameQs[gameIdx]; const distractor = q.options.findIndex((_, i) => i !== q.correctIndex); const pair = gameIdx % 2 === 0 ? [q.correctIndex, distractor] : [distractor, q.correctIndex]; return <section className="tilt-screen">
            <div className="tilt-top"><span className="tilt-pill">Câu {gameIdx + 1}/{gameQs.length}</span><span>Nghiêng đầu hoặc bấm chọn đáp án</span><span className="tilt-score ok">✓ {tiltRight}</span><span className="tilt-score bad">✗ {tiltWrong}</span></div>
            <div className="tilt-question"><MathText text={q.content} /></div>
            <div className="tilt-blocks">
              <button className={`tilt-block left ${tiltFb && pair[0] === q.correctIndex ? 'correct' : tiltFb === 'bad' && pair[0] !== q.correctIndex ? 'wrong' : ''}`} disabled={!!tiltFb} onClick={() => answerTilt(pair[0])}>👈 <MathText text={q.options[pair[0]] ?? ''} /></button>
              <div className="tilt-camera">📷</div>
              <button className={`tilt-block right ${tiltFb && pair[1] === q.correctIndex ? 'correct' : tiltFb === 'bad' && pair[1] !== q.correctIndex ? 'wrong' : ''}`} disabled={!!tiltFb} onClick={() => answerTilt(pair[1])}><MathText text={q.options[pair[1]] ?? ''} /> 👉</button>
            </div>
            {tiltFb && <div className={`tilt-fb ${tiltFb}`}>{tiltFb === 'ok' ? '✓' : '✗'}<small>CÂU TIẾP…</small></div>}
          </section>; })()}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'puzzle' && <section className="puzzle-screen">
            <div className="puzzle-board">{[0, 1, 2, 3, 4, 5].map((i) => <button key={i} className="puzzle-tile" style={{ background: puzzleOpen[i] ? 'linear-gradient(135deg,#fde68a,#f59e0b)' : ['#a855f7', '#3b82f6', '#f97316', '#ec4899', '#22c55e', '#ef4444'][i] }} disabled={puzzleOpen[i]} onClick={() => { setPuzzleTile(i); setPuzzleWrong(-1); }}>{puzzleOpen[i] ? '🌟' : i + 1}</button>)}</div>
            <div className="puzzle-progress"><div style={{ width: `${puzzleOpen.filter(Boolean).length * 100 / 6}%` }} /><span>Đã mở {puzzleOpen.filter(Boolean).length}/6</span></div>
            <button className="primary" onClick={() => setTrainMsg('Tên ảnh bí mật: Ngôi sao vàng')}>Giải mã tên ảnh</button>
            {trainMsg && gameModeId === 'puzzle' && <p className="notice">{trainMsg}</p>}
            {puzzleTile >= 0 && gameQs[puzzleTile] && <div className="game-modal"><div className="game-modal-card"><h3>Ô số {puzzleTile + 1}</h3><MathText text={gameQs[puzzleTile].content} /><div className="modal-answers">{gameQs[puzzleTile].options.map((op, i) => <button key={i} className={puzzleWrong === i ? 'wrong' : ''} onClick={() => { if (i === gameQs[puzzleTile].correctIndex) { playSound('correct'); const open = [...puzzleOpen]; open[puzzleTile] = true; setPuzzleOpen(open); setPuzzleTile(-1); setGameScore(Math.round(open.filter(Boolean).length * 100 / 6)); if (open.filter(Boolean).length >= 6) finishGame(100, 6); } else { playSound('wrong'); setPuzzleWrong(i); } }}>{String.fromCharCode(65 + i)}. <MathText text={op} /></button>)}</div><button onClick={() => setPuzzleTile(-1)}>Đóng</button></div></div>}
          </section>}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'train' && <section className="train-screen">
            <div className="train-track"><span className="train-engine">🚂</span>{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="train-slot">{trainPlaced[i] !== undefined ? '🚃' : i + 1}</span>)}</div>
            <div className="train-yard">{gameQs.slice(0, 6).map((q, i) => <button key={i} className="train-car" style={{ background: ['#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#a855f7', '#ec4899'][i] }} disabled={trainPlaced.includes(i)} onClick={() => setTrainPlaced([...trainPlaced, i])}><span>Toa {i + 1}</span><MathText text={q.options[q.correctIndex] ?? ''} /></button>)}</div>
            <div className="filters"><button onClick={() => setTrainMsg(`Gợi ý: toa tiếp theo là toa ${trainPlaced.length + 1}`)}>Gợi ý</button><button className="primary" disabled={trainPlaced.length < 6} onClick={() => { const ok = trainPlaced.every((v, i) => v === i); setTrainMsg(ok ? '🎉 Đoàn tàu hoàn chỉnh!' : 'Chưa đúng thứ tự, thử lại nhé.'); if (ok) finishGame(100, 6); }}>Kiểm tra</button><button onClick={() => { setTrainPlaced([]); setTrainMsg(''); }}>Xếp lại</button></div>
            {trainMsg && <p className="notice">{trainMsg}</p>}
          </section>}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'flying' && gameQs[gameIdx] && (() => { const answer = (gameQs[gameIdx].options[gameQs[gameIdx].correctIndex] ?? '').replace(/\$/g, ''); const words = answer.split(/\s+/).filter(Boolean); const pool = [...words].sort((a, b) => a.localeCompare(b)); return <section className="flying-screen">
            <div className="flying-top"><span className="flying-pill">Câu {gameIdx + 1}/{gameQs.length}</span><span>Bắt các từ ghép thành đáp án</span><span className="flying-pill">⏳ {gameTimeLeft}s</span></div>
            <div className="flying-question"><MathText text={gameQs[gameIdx].content} /></div>
            <div className="flying-field">{pool.map((w, i) => <button key={i} className="flying-word" style={{ background: ['#ec4899', '#3b82f6', '#22c55e', '#a855f7'][i % 4], animationDelay: `${i * 0.3}s` }} disabled={flyPicked.includes(w)} onClick={() => { playSound('click'); setFlyPicked([...flyPicked, w]); }}>{w}</button>)}</div>
            <div className="flying-bar">{words.map((_, i) => flyPicked[i] ? <button key={i} className="flying-chip" onClick={() => setFlyPicked(flyPicked.filter((_, x) => x !== i))}>{flyPicked[i]}</button> : <span key={i} className="flying-slot" />)}</div>
            <div className="filters"><button className="primary" disabled={flyPicked.length < words.length} onClick={() => { const ok = flyPicked.join(' ') === words.join(' '); if (ok) { playSound('correct'); setGameScore(gameScore + Math.round(100 / gameQs.length)); setGameCorrect(gameCorrect + 1); } else { playSound('wrong'); setGameScore(Math.max(0, Math.round(gameScore * 0.8))); } setTimeout(() => { setFlyPicked([]); if (gameIdx + 1 >= gameQs.length) finishGame(ok ? gameScore + Math.round(100 / gameQs.length) : Math.max(0, Math.round(gameScore * 0.8)), gameCorrect + (ok ? 1 : 0)); else setGameIdx(gameIdx + 1); }, 700); }}>Kiểm tra</button></div>
          </section>; })()}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'crossword' && <section className="cross-screen">
            <div className="cross-board">{gameQs.slice(0, 6).map((q, i) => <button key={i} className={`cross-row ${crossRow === i ? 'sel' : ''}`} disabled={crossDone.includes(i)} onClick={() => setCrossRow(i)}><span className="cross-num">{i + 1}</span>{'TOANHOC'.split('').slice(0, 5).map((ch, ci) => <span key={ci} className={ci === 2 ? 'cross-key' : 'cross-cell'}>{crossDone.includes(i) ? ch : ''}</span>)}</button>)}</div>
            {crossRow >= 0 && gameQs[crossRow] && <div className="cross-qbox"><MathText text={gameQs[crossRow].content} /><div className="modal-answers">{gameQs[crossRow].options.map((op, i) => <button key={i} className={puzzleWrong === i ? 'wrong' : ''} onClick={() => { if (i === gameQs[crossRow].correctIndex) { playSound('correct'); const done = [...crossDone, crossRow]; setCrossDone(done); setCrossRow(-1); setPuzzleWrong(-1); if (done.length >= 6) finishGame(100, 6); } else { playSound('wrong'); setPuzzleWrong(i); } }}>{String.fromCharCode(65 + i)}. <MathText text={op} /></button>)}</div></div>}
          </section>}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'treasure' && <section className="treasure-screen">
            <div className="treasure-map"><div className="hero-grid">{[0, 1, 2, 3, 4].map((y) => [0, 1, 2, 3, 4].map((x) => { const monsters: [number, number][] = [[1, 1], [3, 2], [2, 0], [4, 3]]; const mi = monsters.findIndex(([mx, my]) => mx === x && my === y); const isHero = heroPos[0] === x && heroPos[1] === y; return <span key={`${x}-${y}`} className={mi >= 0 && mi >= heroLetters ? 'monster-cell' : ''}>{isHero ? '🧑' : mi >= 0 && mi >= heroLetters ? '🐲' : x === 4 && y === 0 ? '💎' : '🌲'}</span>; }))}</div>
            <div className="filters"><button onClick={() => setHeroPos([heroPos[0], Math.max(0, heroPos[1] - 1)])}>⬆️</button><button onClick={() => setHeroPos([Math.max(0, heroPos[0] - 1), heroPos[1]])}>⬅️</button><button onClick={() => setHeroPos([Math.min(4, heroPos[0] + 1), heroPos[1]])}>➡️</button><button onClick={() => setHeroPos([heroPos[0], Math.min(4, heroPos[1] + 1)])}>⬇️</button><button className="primary" onClick={() => { const monsters: [number, number][] = [[1, 1], [3, 2], [2, 0], [4, 3]]; setHeroFight(monsters.findIndex(([mx, my]) => mx === heroPos[0] && my === heroPos[1])); }}>TẤN CÔNG</button></div></div>
            <aside className="treasure-panel"><p>🧑 Hộ chiếu người chơi</p><p>PV: {heroHp}</p><div className="treasure-hp"><div style={{ width: `${heroHp}%` }} /></div><p>{heroLetters}/4 từ khóa</p><p style={{ fontSize: 40 }}>{heroLetters >= 4 ? '🔓💎' : '🔒🧰'}</p><div className="treasure-letters">{'TOAN'.split('').map((ch, i) => <span key={i}>{i < heroLetters ? ch : '?'}</span>)}</div></aside>
            {heroFight >= 0 && gameQs[heroFight] && <div className="game-modal"><div className="game-modal-card"><p style={{ fontSize: 54, textAlign: 'center' }}>🐲</p><MathText text={gameQs[heroFight].content} /><div className="modal-answers">{gameQs[heroFight].options.map((op, i) => <button key={i} className={puzzleWrong === i ? 'wrong' : ''} onClick={() => { if (i === gameQs[heroFight].correctIndex) { playSound('correct'); const letters = heroLetters + 1; setHeroLetters(letters); setHeroFight(-1); setPuzzleWrong(-1); if (letters >= 4) finishGame(100, 4); } else { playSound('wrong'); setPuzzleWrong(i); setHeroHp(Math.max(0, heroHp - 25)); } }}>{String.fromCharCode(65 + i)}. <MathText text={op} /></button>)}</div></div></div>}
          </section>}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'stars' && gameQs[gameIdx] && <section className="stars-screen">
            <div className="stars-top"><span className="stars-pill">🧑 {starScore[0]}⭐</span><span className="stars-clock">⏰ 2:00</span><span className="stars-pill">{starScore[1]}⭐ 🤖</span></div>
            <div className="stars-question"><MathText text={gameQs[gameIdx].content} /></div>
            <div className="stars-cols">
              {[0, 1].map((p) => <div key={p} className="stars-player"><div className="stars-camera">📷</div><div className="stars-answers">{gameQs[gameIdx].options.map((op, i) => <button key={i} disabled={starLock[p as 0 | 1]} onClick={() => answerStars(p as 0 | 1, i)}><small>✋ {i + 1} ngón</small><MathText text={op} /></button>)}</div></div>).slice(0, 1)}
              <div className="stars-bag"><span>🎒</span><strong>còn {bag} sao</strong></div>
              {[1].map((p) => <div key={p} className="stars-player"><div className="stars-camera">📷</div><div className="stars-answers">{gameQs[gameIdx].options.map((op, i) => <button key={i} disabled={starLock[1]} onClick={() => answerStars(1, i)}><small>✋ {i + 1} ngón</small><MathText text={op} /></button>)}</div></div>)}
            </div>
          </section>}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && gameModeId === 'fruit' && gameQs[gameIdx] && <section className="fruit-screen">
            <div className="fruit-head"><div className="fruit-qcard"><small>Câu {gameIdx + 1}/{gameQs.length}</small><MathText text={gameQs[gameIdx].content} /><small>Điểm: {gameScore}/100</small></div>
            <div className="fruit-bands">{gameQs[gameIdx].options.map((op, i) => <span key={i} style={{ background: ['#22c55e', '#ef4444', '#eab308', '#a855f7'][i % 4] }}><MathText text={op} /></span>)}</div></div>
            <div className="fruit-field">{gameQs[gameIdx].options.map((op, i) => <button key={i} className="fruit-item" style={{ left: `${8 + i * 24}%`, animationDelay: `${i * 0.4}s` }} disabled={gamePicked !== null} onClick={() => answerGame(i)}>{['🍉', '🍅', '🍋', '🍇'][i % 4]}</button>)}</div>
            <p className="fruit-clock">⏳ {gameTimeLeft}s</p>
            {gamePicked !== null && <p>{gamePicked === gameQs[gameIdx].correctIndex ? '🎉 Chém trúng!' : '😢 Chưa đúng.'} <MathText text={gameQs[gameIdx].explanation} /></p>}
          </section>}
          {access === 'ok' && view === 'play' && gameQs.length > 0 && !gameDone && !['tug', 'fruit', 'versus', 'mines', 'zombie', 'turn', 'match', 'flashcards', 'paced', 'tilt', 'abc', 'paper', 'stars', 'puzzle', 'train', 'flying', 'crossword', 'treasure'].includes(gameModeId) && gameQs[gameIdx] && (<section className="card">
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
          {access === 'ok' && view === 'play' && gameDone && <section className="card"><h3>🏆 Kết thúc trò chơi</h3><p>Điểm: <strong>{gameScore}</strong> • Đúng {gameCorrect}/{gameQs.length} câu • Kỷ lục: {gameBest[gameModeId] ?? gameScore}</p><button className="primary" onClick={() => void startGame(gameModeId)}>Chơi lại</button></section>}
        </main>
    </div>
  );
}
