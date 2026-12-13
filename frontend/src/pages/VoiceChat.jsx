import React, { useRef, useState } from "react";
import {
    Mic,
    Square,
    Loader2,
    Send,
} from "lucide-react";

// TODO: i dont know the ans , i didnt understand ur ans , you tell what it is

function VoiceChat() {

    const [recording, setRecording] = useState(false);
    const [transcript, setTranscript] = useState("");
    const [seconds, setSeconds] = useState(0);
    const [loading, setLoading] = useState(false);

    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const timerRef = useRef(null);

    const startRecording = async () => {

        if (recording) return;

        const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
        });

        const recorder = new MediaRecorder(stream);

        mediaRecorderRef.current = recorder;
        audioChunksRef.current = [];

        recorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                audioChunksRef.current.push(event.data);
            }
        };

        recorder.onstop = async () => {

            clearInterval(timerRef.current);

            setLoading(true);

            const audioBlob = new Blob(audioChunksRef.current, {
                type: "audio/webm",
            });

            const formData = new FormData();

            formData.append(
                "file",
                audioBlob,
                "recording.webm"
            );

            try {

                const response = await fetch(
                    "http://127.0.0.1:8000/speech/transcribe",
                    {
                        method: "POST",
                        body: formData,
                    }
                );

                const data = await response.json();

                setTranscript(data.transcript);

            } catch (err) {

                console.error(err);

            } finally {

                setLoading(false);

            }
        };

        recorder.start();

        setSeconds(0);

        timerRef.current = setInterval(() => {

            setSeconds((prev) => prev + 1);

        }, 1000);

        setRecording(true);
    };

    const stopRecording = () => {

        mediaRecorderRef.current.stop();

        setRecording(false);

    };

    return (

        <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-black px-4 py-8 sm:px-6">

            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#312e81_0%,transparent_50%)] opacity-40" />

            <div className="relative z-10 flex flex-col items-center w-full">

                <h1 className="text-center text-4xl font-bold tracking-tight text-white sm:text-6xl">
                    Intervu Voice
                </h1>

                <p className="mt-3 text-center text-base text-slate-400 sm:text-lg">
                    Speak naturally. AI will handle the rest.
                </p>

                <div className="relative mt-12 sm:mt-20">

                    {recording && (

                        <>
                            <div className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-30 scale-125" />
                            <div className="absolute inset-0 rounded-full bg-red-500 animate-pulse opacity-20 scale-150" />
                        </>

                    )}

                    <button
                        onClick={
                            recording
                                ? stopRecording
                                : startRecording
                        }
                        className={`relative z-10 h-36 w-36 rounded-full flex items-center justify-center transition-all duration-300 shadow-2xl
                        
                        ${recording
                                ? "bg-red-500 scale-110"
                                : "bg-indigo-600 hover:scale-105 hover:bg-indigo-500"
                            }`}
                    >

                        {recording ? (

                            <Square
                                size={42}
                                fill="white"
                                color="white"
                            />

                        ) : (

                            <Mic
                                size={48}
                                color="white"
                            />

                        )}

                    </button>

                </div>

                <div className="mt-10 h-8">

                    {recording ? (

                        <p className="text-red-400 text-xl font-medium animate-pulse">

                            ● Listening... {seconds}s

                        </p>

                    ) : loading ? (

                        <div className="flex items-center gap-3 text-indigo-300">

                            <Loader2
                                className="animate-spin"
                            />

                            <span className="text-lg">

                                Transcribing...

                            </span>

                        </div>

                    ) : (

                        <p className="text-slate-400">

                            Press the microphone and start speaking

                        </p>

                    )}

                </div>

                <div className="mt-10 w-full max-w-4xl sm:mt-16">

                    <div className="flex items-center gap-3 bg-slate-900 border border-slate-700 rounded-2xl p-3 shadow-xl">

                        <input
                            value={transcript}
                            onChange={(e) =>
                                setTranscript(e.target.value)
                            }
                            placeholder="Your speech will appear here..."
                            className="flex-1 bg-transparent outline-none text-white text-lg px-3"
                        />

                        <button
                            className="bg-indigo-600 hover:bg-indigo-500 transition px-5 py-3 rounded-xl"
                        >

                            <Send
                                size={20}
                                color="white"
                            />

                        </button>

                    </div>

                </div>

            </div>

        </div>

    );
}

export default VoiceChat;
