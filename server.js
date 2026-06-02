const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

let connectedUsers = 0;
const usernames = {};

io.on("connection", socket => {
    connectedUsers++;
    io.emit("users-count", connectedUsers);

    socket.on("set-username", name => {
        usernames[socket.id] = name;
        io.emit("notification", `${name} se conectó`);
    });

    socket.on("listener-ready", () => {
        io.emit("new-listener", socket.id);
    });

    socket.on("signal-to-broadcaster", data => {
        io.emit("signal-to-broadcaster", data);
    });

    socket.on("signal-to-listener", data => {
        io.to(data.listenerId).emit("signal-to-listener", data.signal);
    });

    socket.on("chat-message", msg => {
        io.emit("chat-message", msg);
    });

    socket.on("reaction", reaction => {
        io.emit("reaction", reaction);
    });

    socket.on("stop-stream", () => {
        io.emit("stream-stopped");
    });

    socket.on("disconnect", () => {
        connectedUsers--;
        io.emit("users-count", connectedUsers);

        if (usernames[socket.id]) {
            io.emit("notification", `${usernames[socket.id]} salió`);
            delete usernames[socket.id];
        }
    });
});

server.listen(3000, "0.0.0.0", () => {
    console.log("WaveCast ejecutándose");
});
