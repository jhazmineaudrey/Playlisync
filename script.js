const file = document.getElementById("FILE"); // file uploader
const audio = document.getElementById("AUDIO"); // you play audio through this
const canvas = document.getElementById("CANVAS"); // the tag we draw our visualizer to
const playlist = document.getElementById("PLAYLIST");
const ctx = canvas.getContext("2d"); // allows us to draw to the canvas

let songs = []
let playableSongs = []

let audioCtx; // lets us interact with the browser's audio
let analyzer; // the audio analyzer!
let data; // frequency data

file.onchange = () => {
    if (!file.files.length) return;

    const files = Array.from(file.files)

    files.forEach(file => {
        const song = {
            name: file.name.replaceAll(".mp3", ""),
            url: URL.createObjectURL(file)
        };

        songs.push(song);
    });

    updatePlaylist();
}

function updatePlaylist() {
    playlist.innerHTML = "";
    playableSongs.length = 0;

    songs.forEach(song => {
        const newSong = document.createElement("div");
        newSong.classList.add("song");

        newSong.innerHTML = `
            <p><b>${song.name}</b></p>
        `;

        playableSongs.push(song.url);

        playlist.appendChild(newSong);

        newSong.addEventListener("click", (e) => {
            let songDivs = Array.from(playlist.children)

            for (i = 0; i <= songDivs.length - 1; i++) {
                if (songDivs[i] === e.target) {
                    audio.src = playableSongs[i]
                }
                
                if (songDivs[i].classList.contains("picked")) {
                    songDivs[i].classList.remove("picked")
                };
            };

            e.target.classList.add("picked");

        })

    })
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
        const height = data[i];

        ctx.fillRect(
            i * barWidth,
            canvas.height - height,
            barWidth - 1,
            height
        ); // create one bar!
    }

    requestAnimationFrame(draw)
}