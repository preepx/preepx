import React, { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Webcam from "react-webcam";
import { Mic, MicOff, SkipForward, Volume2, Timer, ArrowLeft, ShieldCheck, Signal, PhoneOff, Subtitles, Sparkles, CheckCircle2 } from "lucide-react";
import { evaluateAnswer, saveInterviewResult } from "@/services/interviewAPI";
import { showAppError } from "@/utils/appAlert";
import notify from "@/utils/notify";
import { useFaceDetection } from "@/hooks/useFaceDetection";
import '@/styles/InterviewMode.css';

const InterviewMode = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { jobTitle, jobRole, role, jobTopic, questions, interviewId, fromResume } = location.state || {};

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const candidateName = location.state?.userName || user.fullName || user.name || "Candidate";

  const getInitials = (name) => {
    if (!name || name === "Candidate") return "CK";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState("");
  const [interimAnswer, setInterimAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [feedbackScore, setFeedbackScore] = useState(null);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [questionTimer, setQuestionTimer] = useState(45);
  const [totalDuration, setTotalDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth <= 768 : false
  );
  const fullscreenSupported =
    typeof document !== "undefined" &&
    Boolean(
      document.documentElement?.requestFullscreen ||
      document.documentElement?.webkitRequestFullscreen ||
      document.documentElement?.msRequestFullscreen
    );
  const [showExitModal, setShowExitModal] = useState(false);
  const [permissionsGranted, setPermissionsGranted] = useState(null);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [showCC, setShowCC] = useState(false);
  const [aiText, setAiText] = useState("");
  const [introPlayed, setIntroPlayed] = useState(false);

  const webcamRef = useRef(null);
  const recRef = useRef(null);
  const audioRef = useRef(null);
  const audioUrlRef = useRef(null);
  const ttsCacheRef = useRef(new Map());
  const pendingEvalsRef = useRef([]);

  // Initialize face detection hook
  const { faceWarning } = useFaceDetection(
    webcamRef,
    (isMobileView || !fullscreenSupported || isFullscreen) && permissionsGranted === true
  );
  const timerRef = useRef(null);
  const silenceRef = useRef(null);
  const startTimeRef = useRef(Date.now());

  const answerRef = useRef("");
  const indexRef = useRef(0);
  const allAnswersRef = useRef([]);
  const timerValRef = useRef(45);
  const exitedRef = useRef(false);   // interview exit/done guard
  const busyRef = useRef(false);   // triggerNext in progress
  const isFullScreenRef = useRef(false);   // track fullscreen status
  const interimRef = useRef("");      // keep track of interim transcript
  const speakRequestIdRef = useRef(0);

  const requestMediaPermissions = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 360 } },
        audio: true
      });
      setPermissionsGranted(true);
      stream.getTracks().forEach(t => t.stop());
    } catch (err) {
      setPermissionsGranted(false);
    }
  };

  useEffect(() => {
    const checkIsFull = () => !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
    );

    const syncViewportAndFullscreen = () => {
      const mobile = window.innerWidth <= 768;
      setIsMobileView(mobile);
      const isFull = checkIsFull();
      setIsFullscreen(isFull);
      isFullScreenRef.current = mobile || !fullscreenSupported || isFull;
    };

    syncViewportAndFullscreen();

    const handleFullscreenChange = () => {
      const isFull = checkIsFull();
      setIsFullscreen(isFull);
      const mobile = window.innerWidth <= 768;
      isFullScreenRef.current = mobile || !fullscreenSupported || isFull;

      if (!mobile && fullscreenSupported) {
        if (!isFull) {
          if (audioRef.current) audioRef.current.pause();
        } else {
          if (audioRef.current) audioRef.current.play().catch(() => { });
        }
      }
    };

    window.addEventListener("resize", syncViewportAndFullscreen);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);

    // Attempt to enter fullscreen on mount (desktop only)
    const elem = document.documentElement;
    if (window.innerWidth > 768 && elem.requestFullscreen) {
      elem.requestFullscreen().catch(() => { });
    }

    // Check for camera/mic permissions
    requestMediaPermissions();

    return () => {
      window.removeEventListener("resize", syncViewportAndFullscreen);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
      document.removeEventListener("mozfullscreenchange", handleFullscreenChange);
      document.removeEventListener("MSFullscreenChange", handleFullscreenChange);
    };
  }, []);

  // ── Stop everything ─────────────────────────────────
  const stopAll = () => {
    speakRequestIdRef.current += 1;
    if (audioRef.current) {
      try {
        audioRef.current.onplay = null;
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch (_) { }
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      try {
        URL.revokeObjectURL(audioUrlRef.current);
      } catch (_) { }
      audioUrlRef.current = null;
    }
    setAiSpeaking(false);
    setIsAudioLoading(false);

    if (silenceRef.current) { clearTimeout(silenceRef.current); silenceRef.current = null; }
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }

    if (recRef.current) {
      try {
        recRef.current.onend = null;
        recRef.current.onresult = null;
        recRef.current.onerror = null;
        recRef.current.stop();
      } catch (_) { }
      recRef.current = null;
    }
    setIsListening(false);
    setInterimAnswer("");
  };

  // ── Prefetch & Cache TTS Audio ──────────────────────
  const getTtsBlob = (text) => {
    if (!text) return Promise.resolve(null);
    if (ttsCacheRef.current.has(text)) {
      return ttsCacheRef.current.get(text);
    }

    const baseUrl = import.meta.env.VITE_API_URL || '';
    const ttsUrl = baseUrl.endsWith('/api') ? baseUrl.replace(/\/api$/, '') + '/api/tts' : baseUrl + '/api/tts';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    const fetchPromise = fetch(ttsUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error('TTS generation failed');
        return response.blob();
      })
      .catch((err) => {
        ttsCacheRef.current.delete(text);
        throw err;
      })
      .finally(() => clearTimeout(timeoutId));

    ttsCacheRef.current.set(text, fetchPromise);
    return fetchPromise;
  };

  const prefetchQuestionsFrom = (startIndex, count = 2) => {
    if (!Array.isArray(questions) || !questions.length) return;
    for (let i = startIndex; i < Math.min(questions.length, startIndex + count); i++) {
      const qText = questions[i];
      if (qText && !ttsCacheRef.current.has(qText)) {
        getTtsBlob(qText).catch(() => { });
      }
    }
  };

  // ── TTS ─────────────────────────────────────────────
  const speakQuestion = (text) => {
    return new Promise(async (resolve) => {
      if (exitedRef.current || !text) {
        resolve();
        return;
      }
      stopAll();
      const currentRequestId = speakRequestIdRef.current;
      let resolved = false;
      const done = () => {
        if (!resolved) {
          resolved = true;
          resolve();
        }
      };

      setAiSpeaking(false);
      setAiText(text);

      // Avoid UI flicker when prefetched audio resolves immediately
      const loadingTimer = setTimeout(() => {
        if (speakRequestIdRef.current === currentRequestId && !exitedRef.current) {
          setIsAudioLoading(true);
        }
      }, 90);

      try {
        const blob = await getTtsBlob(text);
        clearTimeout(loadingTimer);

        if (!blob || speakRequestIdRef.current !== currentRequestId || exitedRef.current) {
          setIsAudioLoading(false);
          done();
          return;
        }

        const url = URL.createObjectURL(blob);
        audioUrlRef.current = url;

        const audio = new Audio(url);
        audio.preload = "auto";
        audioRef.current = audio;

        audio.onplay = () => {
          if (speakRequestIdRef.current !== currentRequestId || exitedRef.current) return;
          setIsAudioLoading(false);
          setAiSpeaking(true);
        };

        audio.onended = () => {
          if (speakRequestIdRef.current !== currentRequestId) return;
          setAiSpeaking(false);
          setIsAudioLoading(false);
          setAiText("");
          if (audioUrlRef.current === url) {
            URL.revokeObjectURL(url);
            audioUrlRef.current = null;
          }
          done();
        };

        audio.onerror = () => {
          if (speakRequestIdRef.current !== currentRequestId) return;
          console.error("Audio playback error");
          setAiSpeaking(false);
          setAiText("");
          setIsAudioLoading(false);
          if (audioUrlRef.current === url) {
            URL.revokeObjectURL(url);
            audioUrlRef.current = null;
          }
          done();
        };

        await audio.play();
      } catch (error) {
        clearTimeout(loadingTimer);
        console.error("TTS fetch error:", error);
        setIsAudioLoading(false);
        setAiSpeaking(false);
        done();
      }
    });
  };

  const doSpeak = (text) => {
    speakQuestion(text);
  };

  // ── Speech Recognition ───────────────────────────────
  const startRec = () => {
    if (exitedRef.current || busyRef.current) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;

    if (recRef.current) {
      try { recRef.current.onend = null; recRef.current.stop(); } catch (_) { }
      recRef.current = null;
    }

    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = true;
    recRef.current = rec;

    let processed = 0;

    rec.onstart = () => setIsListening(true);

    rec.onresult = (e) => {
      if (!isFullScreenRef.current) return;
      let newFinal = "";
      let interim = "";
      for (let i = processed; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          newFinal += e.results[i][0].transcript + " ";
          processed = i + 1;
        } else {
          interim += e.results[i][0].transcript;
        }
      }
      if (newFinal.trim()) {
        const updated = (answerRef.current + " " + newFinal).trim();
        answerRef.current = updated;
        setUserAnswer(updated);
      }

      const trimmedInterim = interim.trim();
      interimRef.current = trimmedInterim;
      setInterimAnswer(trimmedInterim);

      // Silence auto-next after user stops speaking
      if (silenceRef.current) clearTimeout(silenceRef.current);
      if (timerValRef.current > 0) {
        silenceRef.current = setTimeout(() => doNext(), 3500);
      }
    };

    rec.onerror = (e) => {
      if (e.error === "not-allowed") {
        showAppError("Microphone access denied. Please allow mic.", "Permission denied");
        exitedRef.current = true;
      }
    };

    rec.onend = () => {
      setIsListening(false);

      // Append any lingering interim answer to the final answer before restarting
      if (interimRef.current) {
        const updated = (answerRef.current + " " + interimRef.current).trim();
        answerRef.current = updated;
        setUserAnswer(updated);
        interimRef.current = "";
        setInterimAnswer("");
      }

      if (!exitedRef.current && !busyRef.current) {
        setTimeout(() => startRec(), 250);
      }
    };

    try { rec.start(); } catch (_) { }
  };

  // ── Advance to next question (non-blocking) ──────────
  const doNext = () => {
    if (!introPlayed || busyRef.current || exitedRef.current) return;
    busyRef.current = true;

    stopAll();

    const idx = indexRef.current;
    const question = (questions || [])[idx];
    const answer = (answerRef.current + " " + interimRef.current).trim();
    interimRef.current = "";
    answerRef.current = "";

    const recordIndex = allAnswersRef.current.length;
    const record = {
      question,
      userAnswer: answer || "(skipped)",
      correct: false,
      feedback: answer ? "Evaluating..." : "No answer provided.",
      score: 0,
    };

    allAnswersRef.current = [...allAnswersRef.current, record];

    if (answer) {
      const evalPromise = evaluateAnswer(question, answer)
        .then((res) => {
          allAnswersRef.current[recordIndex] = {
            ...allAnswersRef.current[recordIndex],
            correct: Boolean(res?.correct),
            feedback: res?.feedback || "No feedback provided.",
            score: res?.score ?? 0,
          };
        })
        .catch(() => {
          allAnswersRef.current[recordIndex] = {
            ...allAnswersRef.current[recordIndex],
            feedback: "Could not evaluate.",
          };
        });
      pendingEvalsRef.current.push(evalPromise);
    }

    if (idx < (questions?.length || 0) - 1) {
      setCurrentIndex(idx + 1);
    } else {
      finishInterview();
    }
  };

  // ── Exit interview — save partial answers ────────────
  const handleExitClick = () => {
    setShowExitModal(true);
  };

  const confirmExit = async () => {
    setShowExitModal(false);
    exitedRef.current = true;
    stopAll();

    if (document.exitFullscreen && document.fullscreenElement) {
      document.exitFullscreen().catch(() => { });
    }

    // Current question ka answer bhi collect karo
    const currentAnswer = (answerRef.current + " " + interimRef.current).trim();
    interimRef.current = "";

    if (pendingEvalsRef.current.length > 0 || currentAnswer) {
      setSaving(true);
      if (pendingEvalsRef.current.length > 0) {
        await Promise.allSettled(pendingEvalsRef.current);
      }
      const partialAnswers = [...allAnswersRef.current];
      if (currentAnswer) {
        partialAnswers.push({
          question: (questions || [])[indexRef.current],
          userAnswer: currentAnswer,
          correct: false,
          feedback: "Interview exited before completion.",
          score: 0,
        });
      }
      if (partialAnswers.length > 0) {
        try {
          await saveInterviewResult({
            interviewId, jobTitle, jobTopic,
            questions: questions || [],
            answers: partialAnswers,
            fromResume,
            status: "pending",
            duration: Math.floor((Date.now() - startTimeRef.current) / 1000),
          });
        } catch (_) { }
      }
      setSaving(false);
    } else if (allAnswersRef.current.length > 0) {
      setSaving(true);
      try {
        await saveInterviewResult({
          interviewId, jobTitle, jobTopic,
          questions: questions || [],
          answers: [...allAnswersRef.current],
          fromResume,
          status: "pending",
          duration: Math.floor((Date.now() - startTimeRef.current) / 1000),
        });
      } catch (_) { }
      setSaving(false);
    }

    navigate("/interview");
  };

  // ── Intro logic ──────────────────────────────────────
  useEffect(() => {
    if (permissionsGranted === true && !introPlayed) {
      const playIntro = async () => {
        // Prefetch first two questions immediately while intro plays
        prefetchQuestionsFrom(0, 2);

        const aiNames = ["Alex", "Jordan", "Taylor", "Morgan", "Sam", "Jamie"];
        const aiName = aiNames[Math.floor(Math.random() * aiNames.length)];

        const hour = new Date().getHours();
        let timeGreeting = "Good evening";
        if (hour >= 0 && hour < 12) {
          timeGreeting = "Good morning";
        } else if (hour >= 12 && hour < 17) {
          timeGreeting = "Good afternoon";
        }
        const greeting = `Hi, ${timeGreeting}`;

        await speakQuestion(`${greeting} ${candidateName}. I am ${aiName}, your AI interviewer. Let's start the interview.`);
        if (!exitedRef.current) {
          setIntroPlayed(true);
        }
      };
      playIntro();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permissionsGranted]);

  // ── Per-question setup ───────────────────────────────
  useEffect(() => {
    if (!questions?.length || permissionsGranted !== true || !introPlayed) return;

    exitedRef.current = false;
    busyRef.current = false;
    answerRef.current = "";
    interimRef.current = "";
    indexRef.current = currentIndex;
    timerValRef.current = 40;

    setUserAnswer("");
    setInterimAnswer("");
    setFeedback("");
    setFeedbackScore(null);
    setQuestionTimer(40);
    setEvaluating(false);

    // Prefetch upcoming questions in the background so transitions/skips are instant
    prefetchQuestionsFrom(currentIndex + 1, 2);

    const runQuestion = async () => {
      await speakQuestion(questions[currentIndex]);

      if (exitedRef.current || busyRef.current) return;

      startRec();

      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        if (!isFullScreenRef.current) return;
        setQuestionTimer(prev => {
          const next = prev <= 1 ? 0 : prev - 1;
          timerValRef.current = next;
          setTotalDuration(Math.floor((Date.now() - startTimeRef.current) / 1000));
          if (next === 0) {
            clearInterval(timerRef.current);
            doNext();
          }
          return next;
        });
      }, 1000);
    };

    runQuestion();

    return () => {
      stopAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, permissionsGranted, introPlayed]);

  // ── Finish interview ─────────────────────────────────
  const finishInterview = async () => {
    exitedRef.current = true;
    stopAll();
    if (document.exitFullscreen && document.fullscreenElement) {
      document.exitFullscreen().catch(() => { });
    }
    if (webcamRef.current?.video?.srcObject) {
      webcamRef.current.video.srcObject.getTracks().forEach(t => t.stop());
    }
    setSaving(true);
    try {
      if (pendingEvalsRef.current.length > 0) {
        await Promise.allSettled(pendingEvalsRef.current);
      }
      const answers = [...allAnswersRef.current];
      const result = await saveInterviewResult({
        interviewId, jobTitle, jobTopic, questions, answers, fromResume,
        status: "completed",
        duration: totalDuration,
      });
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      user.points = (user.points || 0) + (result.pointsEarned || 0);
      user.level = result.level || user.level;
      user.streak = result.streak || user.streak;
      user.interviewsCompleted = (user.interviewsCompleted || 0) + 1;
      if (result.newBadges?.length) {
        user.badges = [...new Set([...(user.badges || []), ...result.newBadges])];
      }
      localStorage.setItem("user", JSON.stringify(user));

      if (result.pointsEarned > 0) {
        notify.success(`+${result.pointsEarned} XP earned!`);

        const newNotif = {
          id: Date.now().toString(),
          title: "Interview Completed",
          message: `You earned ${result.pointsEarned} XP!`,
          time: 'Just now',
          timestamp: Date.now(),
          icon: "⭐",
          read: false
        };
        const existingNotifs = JSON.parse(localStorage.getItem('user_notifications') || '[]');
        localStorage.setItem('user_notifications', JSON.stringify([newNotif, ...existingNotifs]));

        window.dispatchEvent(new CustomEvent('newNotification', {
          detail: { title: "Interview Completed", message: `You earned ${result.pointsEarned} XP!`, icon: "⭐" }
        }));
      }

      navigate("/feedback", {
        state: {
          answers, jobTitle, jobTopic,
          totalScore: result.totalScore,
          maxScore: result.maxScore,
          correctCount: result.correctCount,
          pointsEarned: result.pointsEarned,
          newBadges: result.newBadges,
          duration: totalDuration,
        },
      });
    } catch {
      navigate("/feedback", { state: { answers: [...allAnswersRef.current], jobTitle, jobTopic } });
    } finally {
      setSaving(false);
    }
  };

  // ── Guards ───────────────────────────────────────────
  if (!questions?.length) {
    return (
      <div className="interview-room empty">
        <div className="im-empty-card">
          <h2>No questions found</h2>
          <p>Please select an interview topic or role from the dashboard to begin.</p>
          <button type="button" className="im-empty-btn" onClick={() => navigate("/interview")}>
            <ArrowLeft size={16} /> Back to Dashboard
          </button>
        </div>
      </div>
    );
  }
  if (saving) {
    return (
      <div className="im-saving-screen">
        <div className="im-saving-card" role="status" aria-live="polite">
          <div className="im-saving-loader-wrap">
            <div className="im-saving-ring" />
            <div className="im-saving-icon-badge">
              <Sparkles size={24} />
            </div>
          </div>

          {jobTitle && (
            <div className="im-saving-role-pill">
              <span>{jobTitle}</span>
              {jobTopic && <span>· {jobTopic}</span>}
            </div>
          )}

          <h2 className="im-saving-title">Saving your results...</h2>
          <p className="im-saving-subtitle">
            Compiling AI evaluations, calculating your score, and preparing your detailed feedback report.
          </p>

          <div className="im-saving-progress-track">
            <div className="im-saving-progress-bar" />
          </div>

          <div className="im-saving-steps">
            <span className="im-saving-step done">
              <CheckCircle2 size={13} /> Responses captured
            </span>
            <span className="im-saving-step active">
              <span className="im-saving-dot" /> Generating AI report
            </span>
          </div>
        </div>
      </div>
    );
  }

  const progress = ((currentIndex + 1) / questions.length) * 100;
  const effectiveFullscreen = isMobileView || !fullscreenSupported || isFullscreen;

  return (
    <>
      {permissionsGranted === null && (
        <div className="fullscreen-warning-overlay" style={{ zIndex: 10001 }}>
          <div className="fullscreen-warning-content">
            <h2>Camera &amp; Microphone Access</h2>
            <p>Please allow camera and microphone permissions when prompted to start your AI interview.</p>
            <div className="fullscreen-actions">
              <button className="exit-fullscreen-btn" onClick={() => navigate('/interview')}>
                Go Back
              </button>
              <button
                className="enter-fullscreen-btn"
                onClick={requestMediaPermissions}
              >
                Allow Camera &amp; Mic
              </button>
            </div>
          </div>
        </div>
      )}
      {permissionsGranted === false && (
        <div className="fullscreen-warning-overlay" style={{ zIndex: 10001 }}>
          <div className="fullscreen-warning-content">
            <h2>Camera/Mic Required</h2>
            <p>Please allow camera and microphone permissions in your browser settings to continue the interview.</p>
            <div className="fullscreen-actions">
              <button className="exit-fullscreen-btn" onClick={() => navigate('/interview')}>
                Go Back
              </button>
              <button
                className="enter-fullscreen-btn"
                onClick={requestMediaPermissions}
              >
                Allow Permissions
              </button>
            </div>
            <button
              className="exit-fullscreen-btn"
              style={{ marginTop: '12px', width: '100%' }}
              onClick={() => window.location.reload()}
            >
              Reload Page
            </button>
          </div>
        </div>
      )}
      {!effectiveFullscreen && permissionsGranted === true && (
        <div className="fullscreen-warning-overlay">
          <div className="fullscreen-warning-content">
            <h2>Fullscreen Required</h2>
            <p>The interview must be taken in fullscreen mode to prevent distractions. Timers and recording are paused.</p>
            <div className="fullscreen-actions">
              <button className="exit-fullscreen-btn" onClick={handleExitClick}>
                Exit Interview
              </button>
              <button
                className="enter-fullscreen-btn"
                onClick={() => {
                  const elem = document.documentElement;
                  if (elem.requestFullscreen) elem.requestFullscreen();
                }}
              >
                Enter Fullscreen to Continue
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Removed global face warning popup */}
      <div className={`interview-room ${!effectiveFullscreen ? 'blurred' : ''}`}>
        {/* Header */}
        <div className="im-header">
          <div className="im-header-left">
            <div className="im-logo">
              <img src="/preepx_logo.png" alt="Preepx Logo" className="im-logo-img" />
            </div>
            <div className="im-role">{jobRole || jobTitle || role || 'Frontend Developer'}</div>
          </div>
          <div className="im-header-right">
            <div className="im-header-stats">
              <span className="im-q-count">Q {currentIndex + 1}/{questions.length}</span>
              <div className="im-q-divider" />
              <div className={`im-q-timer ${questionTimer <= 10 ? "danger" : ""}`}>
                <Timer size={15} />
                <span className="im-q-timer-text">
                  00:{questionTimer.toString().padStart(2, '0')}
                </span>
              </div>
            </div>
            <Signal className="im-network-icon" size={20} />
            <div className="im-avatar-small" style={{ overflow: 'hidden', padding: user.profilePic ? '0' : undefined }}>
              {user.profilePic ? (
                <img src={user.profilePic} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                getInitials(candidateName)
              )}
            </div>
          </div>
        </div>

        {/* Main Content Layout */}
        <div className="im-main">
          <div className="im-call-container">
            {isAudioLoading && (
              <div className="im-audio-loading-pill">
                <span className="im-pulse-dot" />
                Interviewer is preparing to speak...
              </div>
            )}

            <div className={`im-big-avatar ${aiSpeaking ? "speaking" : ""}`}>
              I
            </div>

            <div className="im-interviewer-pill">
              <span className="im-interviewer-name">
                Interviewer
              </span>
              <div className={`im-wave ${aiSpeaking ? "active" : ""}`}>
                <span /><span /><span /><span />
              </div>
            </div>

            <div className="im-pip-container">
              {faceWarning && (
                <div className="im-face-warn-badge">
                  ⚠️ {faceWarning}
                </div>
              )}
              <Webcam
                ref={webcamRef}
                audio={false}
                className="im-webcam"
                screenshotFormat="image/jpeg"
                videoConstraints={{ facingMode: "user", width: { ideal: 480 }, height: { ideal: 360 } }}
              />
              <div className="im-pip-badges">
                <span className="im-pip-you">You</span>
                <div className="im-pip-mic">
                  {isListening ? <Mic size={14} color="white" /> : <MicOff size={14} color="#ef4444" />}
                </div>
              </div>
            </div>

            {(!aiSpeaking && !isAudioLoading && isListening) && (
              <div className="im-speaking-pill">
                <Mic size={16} />
                <span className="im-pulse-green-dot" />
                Speak...
              </div>
            )}

            {/* Show Captions when AI is speaking or listening, but NOT when loading the next audio */}
            {((aiSpeaking || isListening || showCC) && !isAudioLoading) && (
              <div className="im-cc-overlay">
                <p>{aiText || questions[currentIndex]}</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="im-footer">
          <div className="im-footer-left">
            <button
              className={`im-control-btn ${showCC ? 'active' : ''}`}
              onClick={() => setShowCC(!showCC)}
              title="Toggle Captions"
            >
              <Subtitles size={20} />
            </button>
          </div>
          <div className="im-footer-center">
            <button
              className="im-end-call-btn"
              onClick={handleExitClick}
              title="End Interview"
            >
              <PhoneOff size={24} />
            </button>
          </div>
          <div className="im-footer-right">
            <button
              className="im-next-btn"
              onClick={doNext}
              disabled={saving || !introPlayed}
              title={!introPlayed ? "Please wait for greeting to finish" : "Skip question"}
            >
              Skip
              <SkipForward size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Custom Exit Modal */}
      {showExitModal && (
        <div className="custom-modal-overlay">
          <div className="custom-modal-content">
            <h3>Leave Interview?</h3>
            <p>Are you sure you want to exit? Your progress so far will be saved and the interview will end.</p>
            <div className="custom-modal-actions">
              <button className="btn-cancel" onClick={() => setShowExitModal(false)}>Cancel</button>
              <button className="btn-confirm" onClick={confirmExit}>Leave Interview</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default InterviewMode;
