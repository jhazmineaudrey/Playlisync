const firebaseConfig = {
    apiKey: "AIzaSyDpf_NhypPV2iD3K2gqd6sj-uVtEl67hSc",
    authDomain: "playlisync.firebaseapp.com",
    databaseURL: "https://playlisync-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "playlisync",
    storageBucket: "playlisync.firebasestorage.app",
    messagingSenderId: "592216449532",
    appId: "1:592216449532:web:542da186a600cd00199279"
  };

firebase.initializeApp(firebaseConfig);
const database = firebase.database();
const songInfoRef = database.ref("songInfo");
const audioRef = database.ref("songAudio");

const MAX_STORAGE = 10 * 1024 * 1024;

const file = document.getElementById("FILE"); // file uploader
const audio = document.getElementById("AUDIO"); // you play audio through this
const canvas = document.getElementById("CANVAS"); // the tag we draw our visualizer to
const playlist = document.getElementById("PLAYLIST");
const ctx = canvas.getContext("2d"); // allows us to draw to the canvas

let songs = []
let audioCtx; // lets us interact with the browser's audio
let analyzer; // the audio analyzer!
let data; // frequency data

file.onchange = async () => {
    if (!file.files.length) return;

    const files = Array.from(file.files);

    for (const selectedFile of files) {
        await uploadSong(selectedFile);
    }

    file.value = "";
};

function updatePlaylist() {
    playlist.innerHTML = "";

    songs.forEach(song => {
        const newSong = document.createElement("div");
        newSong.classList.add("song");

        newSong.innerHTML = `<p><b>${song.name}</b></p>`;

        playlist.appendChild(newSong);

        newSong.addEventListener("click", async () => {
            try {
                const snapshot = await audioRef
                    .child(song.id)
                    .once("value");

                const audioData = snapshot.val();

                if (!audioData) {
                    throw new Error("Audio file not found.");
                }

                audio.src = audioData;
                await audio.play();

                document.querySelectorAll(".song").forEach(div => {
                    div.classList.remove("picked");
                });

                newSong.classList.add("picked");

            } catch (error) {
                console.error("Couldn't play song:", error);
                alert("Couldn't load this song.");
            }
        });
    });
}

audio.onplay = () => { // upon playing the song
    if (!audioCtx) { // make sure everything is only initialized once
        audioCtx = new AudioContext(); // if the browser-audio connection doesn't exist, create it!

        const source = audioCtx.createMediaElementSource(audio); // audio source
        analyzer = audioCtx.createAnalyser();

        source.connect(analyzer); // connect analyzer to the audio 
        analyzer.connect(audioCtx.destination); // send to your speakers

        analyzer.fftSize = 128; // scary fast fourier transform, the math that lets this happen

        data = new Uint8Array(analyzer.frequencyBinCount); // array of frequencies!

        draw();
    }

    audioCtx.resume();
};

function draw() { // define a function called 'draw'
    analyzer.getByteFrequencyData(data);

    ctx.clearRect(0, 0, canvas.width, canvas.height); // clear any other rectangles

    const barWidth = canvas.width / data.length; // define a bar width

    for (let i = 0; i < data.length; i++) { // loop through all frequencies in our data
        const t = i / (data.length - 1);
        const scale = 1 - (t * 0.5);

        const height = (data[i] / 600) * canvas.height * scale;
        const x = i * barWidth;
        
        // const t = i / Math.max(1, data.length - 1);
        const hue = 285 - t * 25;
        const saturation = 95 - t * 15;
        const lightness = 55 + (Math.sin(t * Math.PI) * 10);

        ctx.fillStyle = `hsla(${hue}, ${saturation}%, ${lightness}%, 0.5)`;
        ctx.shadowBlur = 0;

        ctx.fillStyle = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
        ctx.shadowBlur = 80;
        ctx.shadowColor = `hsl(${hue}, ${saturation}%, 50%)`;

        ctx.fillRect(
            canvas.width / 2 - x,
            canvas.height - height,
            barWidth - 1,
            height,
        );
            ctx.fillRect(
            canvas.width / 2 + x,
            canvas.height - height,
            barWidth - 1,
            height
        );

        
        ctx.fillRect(
            canvas.width / 2 - x,
            0,
            barWidth - 1,
            height
        );

        ctx.fillRect(
            canvas.width / 2 + x,
            0,
            barWidth - 1,
            height
        );
    }

    requestAnimationFrame(draw)
}





function fileToDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);

        reader.readAsDataURL(file);
    });
}

async function uploadSong(file) {
    try {
        const audioData = await fileToDataURL(file);
        const encodedSize = new Blob([audioData]).size;

        if (encodedSize >= MAX_STORAGE) {
            alert("This file is too large!");
            return;
        }

        const songID = songInfoRef.push().key;

        // Save audio data
        await audioRef.child(songID).set(audioData);

        // Save song information
        await songInfoRef.child(songID).set({
            name: file.name.replace(/\.mp3$/i, ""),
            size: encodedSize,
            createdAt: firebase.database.ServerValue.TIMESTAMP
        });
    } catch (error) {
        console.error("Upload failed:", error);
        alert("Couldn't upload your song: " + error.message);
    }
}

songInfoRef.on("value", function(snapshot) {
    songs.length = 0;

    snapshot.forEach(child => {
        songs.push({
            id: child.key,
            ...child.val()
        });
    });

    updatePlaylist();
});