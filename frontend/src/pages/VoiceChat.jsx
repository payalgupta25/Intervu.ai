import React, { useRef, useState } from "react";

function VoiceChat() {
    const [recording, setRecording] = useState(false);
    const [transcript, setTranscript] = useState("");

    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);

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

                console.log(data);

                setTranscript(data.transcript);

            } catch (error) {

                console.error(error);

            }
        };

        recorder.start();

        setRecording(true);
    };

    const stopRecording = () => {
        mediaRecorderRef.current.stop();
        setRecording(false);
    };

    return (
        <div className="h-screen w-screen bg-gray-900 flex flex-col justify-center items-center gap-8">

            {!recording ? (
                <button
                    onClick={startRecording}
                    className="bg-green-600 px-8 py-4 rounded-xl text-white text-2xl"
                >
                    🎤 Start Recording
                </button>
            ) : (
                <button
                    onClick={stopRecording}
                    className="bg-red-600 px-8 py-4 rounded-xl text-white text-2xl"
                >
                    ⏹ Stop Recording
                </button>
            )}

            <h1 className="text-white text-2xl">
                {recording ? "Recording..." : "Not Recording"}
            </h1>

            <textarea
                value={transcript}
                readOnly
                className="w-[700px] h-40 rounded-xl p-4 text-black"
            />

        </div>
    );
}

export default VoiceChat;