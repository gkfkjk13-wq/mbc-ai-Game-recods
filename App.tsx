
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from './supabaseClient';
import { GameRecord, GuessEntry, GameStatus } from './types';
import { 
  Trophy, 
  Play, 
  RefreshCcw, 
  Hash, 
  Timer, 
  User, 
  ChevronUp, 
  ChevronDown, 
  CheckCircle2,
  ListRestart
} from 'lucide-react';

const App: React.FC = () => {
  // Game State
  const [playerName, setPlayerName] = useState('');
  const [status, setStatus] = useState<GameStatus>('idle');
  const [targetNumber, setTargetNumber] = useState(0);
  const [currentGuess, setCurrentGuess] = useState('');
  const [guesses, setGuesses] = useState<GuessEntry[]>([]);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [bestRecord, setBestRecord] = useState<GameRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load best record from Supabase
  const fetchBestRecord = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('game_records')
        .select('*')
        .order('attempts', { ascending: true })
        .order('time_seconds', { ascending: true })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching record:', error);
      } else {
        setBestRecord(data || null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBestRecord();
  }, [fetchBestRecord]);

  // Timer logic
  useEffect(() => {
    if (status === 'playing') {
      timerRef.current = window.setInterval(() => {
        setElapsedTime(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status]);

  const startGame = () => {
    if (!playerName.trim()) {
      alert('이름을 입력해주세요!');
      return;
    }
    setTargetNumber(Math.floor(Math.random() * 100) + 1);
    setStatus('playing');
    setGuesses([]);
    setElapsedTime(0);
    setFeedback('1에서 100 사이의 숫자를 맞춰보세요!');
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleGuess = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(currentGuess);

    if (isNaN(val) || val < 1 || val > 100) {
      setFeedback('1~100 사이의 유효한 숫자를 입력하세요.');
      return;
    }

    const newResult: GuessEntry['result'] = 
      val < targetNumber ? 'up' : val > targetNumber ? 'down' : 'correct';

    const newEntry: GuessEntry = {
      value: val,
      result: newResult,
      timestamp: Date.now()
    };

    const updatedGuesses = [newEntry, ...guesses];
    setGuesses(updatedGuesses);
    setCurrentGuess('');

    if (newResult === 'correct') {
      handleWin(updatedGuesses.length);
    } else {
      setFeedback(newResult === 'up' ? '더 큰 숫자입니다! (UP)' : '더 작은 숫자입니다! (DOWN)');
    }
  };

  const handleWin = async (attempts: number) => {
    setStatus('won');
    setFeedback(`정답입니다! 총 ${attempts}번 만에 맞췄습니다.`);

    try {
      await supabase.from('game_records').insert([
        { 
          player_name: playerName, 
          attempts: attempts, 
          time_seconds: elapsedTime 
        }
      ]);
      
      // Refresh best record after winning
      fetchBestRecord();
    } catch (err) {
      console.error('Failed to save record', err);
    }
  };

  const resetGame = () => {
    setStatus('idle');
    setGuesses([]);
    setCurrentGuess('');
    setElapsedTime(0);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}분 ${secs}초` : `${secs}초`;
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-500/10 blur-[120px] rounded-full"></div>
      </div>

      <div className="w-full max-w-md relative z-10">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent mb-2">
            1~100 숫자 맞추기
          </h1>
          <p className="text-slate-400">최고의 기록에 도전하세요!</p>
        </header>

        {/* Best Record Section */}
        <div className="glass-panel rounded-2xl p-5 mb-6 shadow-xl">
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="text-yellow-400 w-5 h-5" />
            <h2 className="font-bold text-lg">명예의 전당 (현재 최고)</h2>
          </div>
          {isLoading ? (
            <div className="animate-pulse flex space-x-4">
              <div className="flex-1 space-y-4 py-1">
                <div className="h-4 bg-slate-700 rounded w-3/4"></div>
                <div className="h-4 bg-slate-700 rounded"></div>
              </div>
            </div>
          ) : bestRecord ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-800/50 p-3 rounded-xl border border-white/5">
                <p className="text-xs text-slate-500 mb-1 uppercase tracking-wider">플레이어</p>
                <p className="font-semibold text-white truncate flex items-center gap-2">
                  <User className="w-3 h-3 text-blue-300" /> {bestRecord.player_name}
                </p>
              </div>
              <div className="bg-slate-800/50 p-3 rounded-xl border border-white/5">
                <p className="text-xs text-slate-500 mb-1 uppercase tracking-wider">기록</p>
                <p className="font-semibold text-white flex items-center gap-2">
                   <Hash className="w-3 h-3 text-blue-400" /> {bestRecord.attempts}회 / <Timer className="w-3 h-3 text-purple-400" /> {formatTime(bestRecord.time_seconds)}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-slate-500 text-center py-4">기록이 아직 없습니다. 첫 번째 주인공이 되어보세요!</p>
          )}
        </div>

        {/* Game Area */}
        {status === 'idle' && (
          <div className="glass-panel rounded-2xl p-6 shadow-xl text-center">
            <label className="block text-left mb-2 text-sm text-slate-400">참여자 이름</label>
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && startGame()}
              placeholder="이름을 입력하세요..."
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 mb-6"
            />
            <button
              onClick={startGame}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold py-4 rounded-xl shadow-lg transform transition active:scale-95 flex items-center justify-center gap-2"
            >
              <Play className="w-5 h-5" /> 게임 시작하기
            </button>
          </div>
        )}

        {(status === 'playing' || status === 'won') && (
          <>
            <div className="glass-panel rounded-2xl p-6 shadow-xl mb-6">
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-500 uppercase">시도 횟수</span>
                    <span className="text-2xl font-bold text-blue-400">{guesses.length}</span>
                  </div>
                  <div className="w-[1px] h-8 bg-slate-700"></div>
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-500 uppercase">진행 시간</span>
                    <span className="text-2xl font-bold text-purple-400">{formatTime(elapsedTime)}</span>
                  </div>
                </div>
                {status === 'won' && (
                  <button onClick={resetGame} className="p-2 hover:bg-slate-700 rounded-lg transition text-slate-400">
                    <ListRestart className="w-6 h-6" />
                  </button>
                )}
              </div>

              {status === 'playing' ? (
                <form onSubmit={handleGuess} className="space-y-4">
                  <div className="relative">
                    <input
                      ref={inputRef}
                      type="number"
                      min="1"
                      max="100"
                      value={currentGuess}
                      onChange={(e) => setCurrentGuess(e.target.value)}
                      placeholder="숫자 입력"
                      className="w-full bg-slate-800 border-2 border-slate-700 rounded-2xl px-6 py-5 text-4xl font-bold text-center text-white focus:outline-none focus:border-blue-500 transition shadow-inner"
                    />
                    <button 
                      type="submit"
                      className="mt-4 w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl shadow-lg flex items-center justify-center gap-2"
                    >
                      제출하기
                    </button>
                  </div>
                </form>
              ) : (
                <div className="text-center py-4">
                  <CheckCircle2 className="w-16 h-16 text-green-400 mx-auto mb-4" />
                  <h3 className="text-2xl font-bold text-white mb-1">축하합니다!</h3>
                  <p className="text-slate-400">{feedback}</p>
                  <button 
                    onClick={startGame}
                    className="mt-6 w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2"
                  >
                    <RefreshCcw className="w-5 h-5" /> 다시 도전
                  </button>
                </div>
              )}

              {feedback && status === 'playing' && (
                <p className={`mt-4 text-center font-medium ${feedback.includes('정답') ? 'text-green-400' : 'text-amber-400 animate-bounce'}`}>
                  {feedback}
                </p>
              )}
            </div>

            {/* Guesses History */}
            <div className="glass-panel rounded-2xl p-5 shadow-xl">
              <h3 className="text-sm font-semibold text-slate-400 mb-3 uppercase tracking-wider">입력 기록</h3>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                {guesses.map((g, idx) => (
                  <div 
                    key={g.timestamp} 
                    className={`flex items-center justify-between p-3 rounded-xl border ${
                      g.result === 'correct' 
                        ? 'bg-green-500/10 border-green-500/30' 
                        : 'bg-slate-800/50 border-white/5'
                    } ${idx === 0 ? 'ring-1 ring-blue-500/50' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 flex items-center justify-center bg-slate-700 rounded-lg text-sm font-bold text-slate-300">
                        {guesses.length - idx}
                      </span>
                      <span className="text-xl font-bold">{g.value}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {g.result === 'up' && <span className="flex items-center text-red-400 text-xs font-bold uppercase"><ChevronUp className="w-4 h-4" /> UP</span>}
                      {g.result === 'down' && <span className="flex items-center text-blue-400 text-xs font-bold uppercase"><ChevronDown className="w-4 h-4" /> DOWN</span>}
                      {g.result === 'correct' && <span className="flex items-center text-green-400 text-xs font-bold uppercase"><CheckCircle2 className="w-4 h-4" /> CORRECT</span>}
                    </div>
                  </div>
                ))}
                {guesses.length === 0 && (
                  <p className="text-center py-8 text-slate-600 italic">아직 입력된 숫자가 없습니다.</p>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <footer className="mt-12 text-slate-600 text-xs">
        Powered by Supabase & React
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
};

export default App;
