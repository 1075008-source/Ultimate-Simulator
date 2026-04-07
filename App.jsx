import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Zap, Timer, Play, RotateCcw, Award } from "lucide-react";

const GOALS = [
  { id: "sandwich", text: "Make a perfect sandwich", difficulty: 1, unlock: 1 },
  { id: "homework", text: "Finish homework correctly", difficulty: 2, unlock: 2 },
  { id: "cooking", text: "Cook a full meal", difficulty: 3, unlock: 3 },
  { id: "business", text: "Start a small business", difficulty: 5, unlock: 5 }
];

const ACHIEVEMENTS = [
  { id: "first_win", text: "First Success", check: (r) => r && r.failures === 0 },
  { id: "perfect", text: "Perfect Planner", check: (r) => r && r.clarity > 90 && r.failures === 0 },
  { id: "risk_taker", text: "Risk Taker", check: (r) => r && r.failures > 2 },
];

export default function UltimateSimulator() {
  const [steps, setSteps] = useState("");
  const [result, setResult] = useState(null);
  const [personType, setPersonType] = useState("average");
  const [goal, setGoal] = useState(GOALS[0]);
  const [xp, setXp] = useState(() => Number(localStorage.getItem("xp") || 0));
  const [level, setLevel] = useState(() => Number(localStorage.getItem("level") || 1));
  const [achievements, setAchievements] = useState(() => JSON.parse(localStorage.getItem("achievements") || "[]"));
  const [leaderboard, setLeaderboard] = useState(() => JSON.parse(localStorage.getItem("leaderboard") || "[]"));
  const [timeLeft, setTimeLeft] = useState(60);
  const [playing, setPlaying] = useState(false);
  const [popup, setPopup] = useState(null);

  useEffect(() => {
    localStorage.setItem("xp", xp);
    localStorage.setItem("level", level);
    localStorage.setItem("achievements", JSON.stringify(achievements));
    localStorage.setItem("leaderboard", JSON.stringify(leaderboard));
  }, [xp, level, achievements, leaderboard]);

  useEffect(() => {
    if (!playing || timeLeft <= 0) return;
    const t = setTimeout(() => setTimeLeft(t => t - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, playing]);

  const analyzeStep = (s) => {
    let score = 0;
    if (s.length > 20) score++;
    if (/[,.]/.test(s)) score++;
    if (/\b(careful|slowly|exactly|measure|check)\b/i.test(s)) score++;
    return score;
  };

  const playGame = () => {
    setPlaying(true);
    const stepList = steps.split("\n").filter(s => s.trim());

    let totalScore = 0;
    let failures = 0;

    stepList.forEach(step => {
      let score = analyzeStep(step);
      totalScore += score;
      let success = score >= 2;
      if (personType === "lazy" && score < 2) success = false;
      if (personType === "expert" && score < 2) success = true;
      if (personType === "distracted" && Math.random() < 0.3) success = false;
      if (!success) failures++;
    });

    const clarity = Math.round((totalScore / (stepList.length * 3)) * 100);

    let outcome = failures === 0 ? "🏆 SUCCESS" : failures <= 2 ? "👍 OK" : "💥 FAIL";
    let earnedXP = (failures === 0 ? 50 : 10) * goal.difficulty;

    const newXP = xp + earnedXP;
    const newLevel = Math.floor(newXP / 100) + 1;

    setXp(newXP);
    setLevel(newLevel);

    const newResult = { clarity, failures, outcome };
    setResult(newResult);

    // achievements
    ACHIEVEMENTS.forEach(a => {
      if (a.check(newResult) && !achievements.includes(a.id)) {
        setAchievements(prev => [...prev, a.id]);
        setPopup(`🏆 Achievement Unlocked: ${a.text}`);
        setTimeout(() => setPopup(null), 3000);
      }
    });

    // leaderboard
    const entry = { score: clarity, date: Date.now() };
    const newBoard = [...leaderboard, entry].sort((a,b)=>b.score-a.score).slice(0,5);
    setLeaderboard(newBoard);

    setPlaying(false);
    setTimeLeft(60);
  };

  const unlockedGoals = GOALS.filter(g => level >= g.unlock);

  return (
    <div className="min-h-screen bg-black text-white p-6">
      <div className="max-w-4xl mx-auto space-y-6">

        <h1 className="text-4xl font-bold text-center">🎮 Ultimate Simulator</h1>

        <div className="grid grid-cols-3 gap-4">
          <Card><CardContent className="p-4">🏆 Level {level}</CardContent></Card>
          <Card><CardContent className="p-4">⚡ XP {xp}<Progress value={xp%100}/></CardContent></Card>
          <Card><CardContent className="p-4">⏱ {timeLeft}s</CardContent></Card>
        </div>

        <Card>
          <CardContent className="p-4 space-y-3">
            <Select onValueChange={(v)=>setGoal(GOALS.find(g=>g.id===v))}>
              <SelectTrigger><SelectValue placeholder="Goal"/></SelectTrigger>
              <SelectContent>
                {unlockedGoals.map(g=>(<SelectItem key={g.id} value={g.id}>{g.text}</SelectItem>))}
              </SelectContent>
            </Select>

            <Textarea value={steps} onChange={e=>setSteps(e.target.value)} placeholder="Write steps..."/>

            <Button onClick={playGame}><Play/> Play</Button>
          </CardContent>
        </Card>

        {result && (
          <Card>
            <CardContent className="p-4">
              <h2>{result.outcome}</h2>
              <p>Clarity: {result.clarity}%</p>
              <p>Failures: {result.failures}</p>
            </CardContent>
          </Card>
        )}

        {/* Leaderboard */}
        <Card>
          <CardContent className="p-4">
            <h2 className="font-bold mb-2">🏆 Leaderboard</h2>
            {leaderboard.map((l,i)=>(
              <p key={i}>#{i+1} - {l.score}%</p>
            ))}
          </CardContent>
        </Card>

        {/* Achievements */}
        <Card>
          <CardContent className="p-4">
            <h2 className="font-bold mb-2">🎖 Achievements</h2>
            {ACHIEVEMENTS.map(a=>(
              <p key={a.id}>{achievements.includes(a.id)?"✅":"⬜"} {a.text}</p>
            ))}
          </CardContent>
        </Card>

        <AnimatePresence>
          {popup && (
            <motion.div
              initial={{opacity:0,y:-20}}
              animate={{opacity:1,y:0}}
              exit={{opacity:0}}
              className="fixed top-4 right-4 bg-yellow-500 text-black p-3 rounded-xl"
            >
              {popup}
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
