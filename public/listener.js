const socket = io();

const username=document.getElementById("username");
const connectBtn=document.getElementById("connectBtn");
const disconnectBtn=document.getElementById("disconnectBtn");
const status=document.getElementById("status");
const liveVideo=document.getElementById("liveVideo");
const users=document.getElementById("users");
const notifications=document.getElementById("notifications");
const chatInput=document.getElementById("chatInput");
const sendBtn=document.getElementById("sendBtn");
const chatBox=document.getElementById("chatBox");

let peer=null;

connectBtn.onclick=()=>{
    socket.emit("set-username",username.value||"Anónimo");

    peer=new SimplePeer({
        initiator:false,
        trickle:false
    });

    peer.on("signal",signal=>{
        socket.emit("signal-to-broadcaster",{
            listenerId:socket.id,
            signal
        });
    });

    peer.on("stream",stream=>{
        liveVideo.srcObject=stream;
        status.textContent="Transmitiendo";
    });

    socket.emit("listener-ready");
};

disconnectBtn.onclick=()=>{
    if(peer){
        peer.destroy();
        peer=null;
        status.textContent="Desconectado";
    }
};

socket.on("signal-to-listener",signal=>{
    if(peer) peer.signal(signal);
});

socket.on("users-count",count=>users.textContent=count);

sendBtn.onclick=()=>{
    socket.emit("chat-message",(username.value||"Listener")+": "+chatInput.value);
    chatInput.value="";
};

socket.on("chat-message",msg=>{
    chatBox.innerHTML+=`<p>${msg}</p>`;
});

function sendReaction(r){
    socket.emit("reaction",r);
}
window.sendReaction=sendReaction;

socket.on("notification",msg=>{
    notifications.innerHTML+=`<p>${msg}</p>`;
});
