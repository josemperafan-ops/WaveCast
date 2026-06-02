const socket = io();

const micBtn = document.getElementById("micBtn");
const muteBtn = document.getElementById("muteBtn");
const cameraBtn = document.getElementById("cameraBtn");
const webcamBtn = document.getElementById("webcamBtn");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const songInput = document.getElementById("songInput");
const audioPlayer = document.getElementById("audioPlayer");
const localVideo = document.getElementById("localVideo");
const users = document.getElementById("users");
const reactions = document.getElementById("reactions");
const notifications = document.getElementById("notifications");
const chatInput = document.getElementById("chatInput");
const sendBtn = document.getElementById("sendBtn");
const chatBox = document.getElementById("chatBox");

let micStream = null;
let songStream = null;
let videoStream = null;
let streaming = false;

const peers = {};

function buildFinalStream() {
    const finalStream = new MediaStream();

    if (videoStream) {
        videoStream.getVideoTracks().forEach(track => {
            finalStream.addTrack(track);
        });

        videoStream.getAudioTracks().forEach(track => {
            finalStream.addTrack(track);
        });
    }

    if (micStream) {
        micStream.getAudioTracks().forEach(track => {
            finalStream.addTrack(track);
        });
    }

    if (songStream) {
        songStream.getAudioTracks().forEach(track => {
            finalStream.addTrack(track);
        });
    }

    return finalStream;
}

function createPeer(listenerId) {
    const peer = new SimplePeer({
        initiator: true,
        trickle: false,
        stream: buildFinalStream()
    });

    peer.on("signal", signal => {
        socket.emit("signal-to-listener", {
            listenerId,
            signal
        });
    });

    peers[listenerId] = peer;
}

function reconnectAllListeners() {
    if (!streaming) return;

    Object.values(peers).forEach(peer => peer.destroy());

    for (const id in peers) {
        delete peers[id];
    }

    socket.emit("refresh-stream");
}

micBtn.onclick = async () => {
    micStream = await navigator.mediaDevices.getUserMedia({
        audio: true
    });

    if (streaming) reconnectAllListeners();

    alert("Micrófono activado");
};

cameraBtn.onclick = async () => {
    videoStream = await navigator.mediaDevices.getDisplayMedia({
        video: true
    });

    localVideo.srcObject = videoStream;

    if (streaming) reconnectAllListeners();

    alert("Pantalla compartida");
};

webcamBtn.onclick = async () => {
    videoStream = await navigator.mediaDevices.getUserMedia({
        video: true,
	audio: true
    });

    localVideo.srcObject = videoStream;

    if (streaming) reconnectAllListeners();

    alert("Cámara web activada");
};

songInput.onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;

    audioPlayer.src = URL.createObjectURL(file);
    await audioPlayer.play();

    const ctx = new AudioContext();
    const source = ctx.createMediaElementSource(audioPlayer);
    const dest = ctx.createMediaStreamDestination();

    source.connect(dest);
    source.connect(ctx.destination);

    songStream = dest.stream;

    if (streaming) reconnectAllListeners();

    alert("Canción cargada");
};

muteBtn.onclick = () => {
    if (micStream) {
        micStream.getAudioTracks().forEach(track => {
            track.enabled = !track.enabled;
        });
    }
};

startBtn.onclick = () => {
    streaming = true;
    alert("Streaming iniciado");
};

stopBtn.onclick = () => {
    streaming = false;

    Object.values(peers).forEach(peer => peer.destroy());

    socket.emit("stop-stream");
};

socket.on("new-listener", listenerId => {
    if (streaming) createPeer(listenerId);
});

socket.on("signal-to-broadcaster", ({ listenerId, signal }) => {
    if (peers[listenerId]) {
        peers[listenerId].signal(signal);
    }
});

socket.on("users-count", count => {
    users.textContent = count;
});

sendBtn.onclick = () => {
    socket.emit("chat-message", "Broadcaster: " + chatInput.value);
    chatInput.value = "";
};

socket.on("chat-message", msg => {
    chatBox.innerHTML += `<p>${msg}</p>`;
});

socket.on("reaction", reaction => {
    reactions.innerHTML += reaction + " ";
});

socket.on("notification", msg => {
    notifications.innerHTML += `<p>${msg}</p>`;
});
